import { NextResponse, after, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { safeNextPath } from "@/lib/auth/next-path";
import { earlyAccessFromNextPath } from "@/lib/auth/early-access";
import { logEarlyAccessEvent } from "@/lib/early-access/server";
import { recordEarlyAccessSignup } from "@/lib/repositories/early-access";
import { discardNewAccountWhileClosed } from "@/lib/auth/signup-gate";

// GET /auth/callback — exchanges the PKCE `code` from Supabase Auth (signup
// confirmation emails, Google sign-in) for a session, then redirects to
// `next` (same-site only) or the dashboard. The (app) layout sends a student
// who hasn't finished the onboarding wizard on to /onboarding (SPEC §4.1).
//
// On failure (an expired link, Google sign-in cancelled) the login page shows
// an error from ?auth_error=1.
//
// Google from /signup?early=1 comes back with next=/onboarding?early=1&src=…&vid=…:
// the account is recorded and flagged as an early-access signup, and the
// outcome is logged for the stats dashboard (lib/early-access).
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const requested = safeNextPath(searchParams.get("next"));
  const next = requested ?? "/dashboard";
  const early = earlyAccessFromNextPath(requested);
  const userAgent = request.headers.get("user-agent") ?? "";
  const log = (event: "google_ok" | "google_error", detail: string) => {
    if (!early) return;
    after(() =>
      logEarlyAccessEvent(
        { event, detail, source: early.source, visitor: early.visitor },
        userAgent,
      ),
    );
  };

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);

    if (!error) {
      // Signups closed (lib/auth/signup-gate.ts): a Google sign-in that just
      // created an account leaves nothing behind and lands on the notice.
      const discarded = await discardNewAccountWhileClosed(supabase).catch((err: unknown) => {
        console.error("[signup-gate] checking the new account failed", err);
        return false;
      });
      if (discarded) {
        log("google_error", "closed");
        return NextResponse.redirect(`${origin}/signup${early ? "?early=1" : ""}`);
      }
      if (early) {
        const result = await recordEarlyAccessSignup(supabase, {
          method: "google",
          ...early,
        }).catch((err: unknown) => {
          console.error("[early-access] recording the signup failed", err);
          return "unrecorded";
        });
        // The same account flag as an email signup: the thank-you message opens
        // at the end of the onboarding wizard, also in a later session.
        if (result !== "existing") {
          const { error: flagError } = await supabase.auth.updateUser({
            data: { early_access: true },
          });
          if (flagError) console.error("[early-access] flagging the account failed", flagError);
        }
        log("google_ok", result);
      }
      return NextResponse.redirect(`${origin}${next}`);
    }
    log("google_error", error.code ?? "exchange_failed");
  } else {
    // Google sends the user back with ?error= (e.g. access_denied) when sign-in
    // is cancelled.
    log("google_error", searchParams.get("error_code") ?? searchParams.get("error") ?? "no_code");
  }

  return NextResponse.redirect(`${origin}/login?auth_error=1`);
}
