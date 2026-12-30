"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PRIVACY_PATH } from "@/lib/legal/privacy";
import { TERMS_PATH } from "@/lib/legal/terms";
import { PrivacyNotice } from "@/components/legal/privacy-notice";
import { FormError } from "@/components/ui/form-error";
import { Checkbox } from "@/components/ui/checkbox";
import { AuthShell } from "@/components/auth/auth-shell";
import { AuthDivider, GoogleButton } from "@/components/auth/google-button";
import { isEarlyAccess } from "@/lib/auth/early-access";
import { currentEarlyAccessContext, trackEarlyAccess } from "@/lib/early-access/track-client";
import { signUpAndCheckSession } from "@/lib/auth/signup-actions";
import { trackStartRegistration } from "@/lib/analytics/meta-pixel";

// /signup?early=1 — from the early-access landing page.
function isEarlyAccessPage(): boolean {
  return isEarlyAccess(new URLSearchParams(window.location.search));
}

// Signup is just an account (SPEC §4.1, CR 27.10.2026): email + password, or
// Google. Everything else is asked by the onboarding wizard right after.
export function SignupForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [agreedToTerms, setAgreedToTerms] = useState(false);
  const [error, setError] = useState<{ message: string; field: "email" | "terms" } | null>(null);
  const [isPending, startTransition] = useTransition();
  const emailRef = useRef<HTMLInputElement>(null);
  const termsRef = useRef<HTMLButtonElement>(null);
  // An early-access signup (/signup?early=1, from the landing page) goes on
  // like any other: the account is flagged, and the thank-you message opens at
  // the end of the onboarding wizard. Its steps are counted for the stats
  // dashboard (lib/early-access).
  const viewTracked = useRef(false);
  useEffect(() => {
    if (viewTracked.current || !isEarlyAccessPage()) return;
    viewTracked.current = true;
    trackEarlyAccess("signup_view");
  }, []);

  function continueAfterSignup(hasSession: boolean) {
    if (hasSession) {
      router.push("/onboarding");
    } else {
      toast.success("נרשמת בהצלחה! בדוק/י את המייל שלך כדי לאמת את החשבון.");
      router.push("/login");
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!agreedToTerms) {
      if (isEarlyAccessPage()) trackEarlyAccess("signup_error", "terms");
      setError({ message: "יש לאשר את תנאי השימוש ומדיניות הפרטיות", field: "terms" });
      termsRef.current?.focus();
      return;
    }
    setError(null);

    const early = isEarlyAccessPage();
    startTransition(async () => {
      const result = await signUpAndCheckSession(
        email,
        password,
        undefined,
        early ? currentEarlyAccessContext() : null,
      );
      if (!result.ok) {
        setError({ message: result.error ?? "ההרשמה נכשלה. נסו שוב", field: "email" });
        emailRef.current?.focus();
        return;
      }
      continueAfterSignup(!!result.hasSession);
    });
  }

  return (
    <AuthShell title="בואו נכיר 👋" subtitle="פותחים חשבון בחצי דקה, וממשיכים ללמוד ביחד">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="email">אימייל</Label>
          <Input
            ref={emailRef}
            id="email"
            type="email"
            aria-invalid={error?.field === "email" ? true : undefined}
            aria-describedby={error?.field === "email" ? "signup-error" : undefined}
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            onFocus={() => trackStartRegistration("email")}
            required
            className="h-11"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="password">סיסמה</Label>
          <Input
            id="password"
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            onFocus={() => trackStartRegistration("email")}
            required
            minLength={8}
            className="h-11"
            aria-describedby="password-hint"
          />
          <p id="password-hint" className="text-xs text-muted-foreground">
            לפחות 8 תווים
          </p>
        </div>
        <label className="flex items-start gap-2 text-sm">
          <Checkbox
            ref={termsRef}
            aria-invalid={error?.field === "terms" ? true : undefined}
            aria-describedby={error?.field === "terms" ? "signup-error" : undefined}
            checked={agreedToTerms}
            onCheckedChange={(checked) => setAgreedToTerms(checked === true)}
            className="mt-0.5"
          />
          <span className="text-muted-foreground">
            אני מאשר/ת את{" "}
            <Link
              href={TERMS_PATH}
              target="_blank"
              className="font-medium text-primary underline underline-offset-2"
            >
              תנאי השימוש
              <span className="sr-only"> (נפתח בלשונית חדשה)</span>
            </Link>{" "}
            ואת{" "}
            <Link
              href={PRIVACY_PATH}
              target="_blank"
              className="font-medium text-primary underline underline-offset-2"
            >
              מדיניות הפרטיות
              <span className="sr-only"> (נפתח בלשונית חדשה)</span>
            </Link>
          </span>
        </label>
        <PrivacyNotice context="signup" />
        <FormError id="signup-error" message={error?.message ?? null} />
        <Button
          type="submit"
          variant="gradient"
          className="h-12 w-full text-base"
          disabled={isPending}
        >
          {isPending ? "יוצר חשבון..." : "יצירת חשבון"}
        </Button>
      </form>

      <AuthDivider />
      <GoogleButton signup />
      <p className="mt-3 text-center text-xs text-muted-foreground">
        בהמשך עם Google את/ה מאשר/ת את{" "}
        <Link
          href={TERMS_PATH}
          target="_blank"
          className="font-medium text-primary underline underline-offset-2"
        >
          תנאי השימוש
          <span className="sr-only"> (נפתח בלשונית חדשה)</span>
        </Link>{" "}
        ואת{" "}
        <Link
          href={PRIVACY_PATH}
          target="_blank"
          className="font-medium text-primary underline underline-offset-2"
        >
          מדיניות הפרטיות
          <span className="sr-only"> (נפתח בלשונית חדשה)</span>
        </Link>
      </p>

      <p className="mt-6 text-center text-sm text-muted-foreground">
        כבר יש לך חשבון?{" "}
        <Link href="/login" className="font-medium text-primary hover:underline">
          התחברות
        </Link>
      </p>
    </AuthShell>
  );
}
