import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createAdminClient } from "@/lib/supabase/admin";

// Signups are closed until the terms, privacy policy and accessibility
// statement written by the lawyer are published (Change Request 07.12.2026,
// SPEC §4.1). No new account is created while closed; existing accounts sign
// in as usual. Open by default (23.12.2026, testers): SIGNUP_OPEN=0 in Vercel
// (and a redeploy) closes them again.
export function isSignupOpen(): boolean {
  return process.env.SIGNUP_OPEN !== "0";
}

export const SIGNUP_CLOSED_ERROR = "ההרשמה עדיין לא נפתחה. היא תיפתח בימים הקרובים.";

// Google sign-in creates an account for an email it hasn't seen, and that
// can't be prevented up front. While signups are closed, an account this
// sign-in has just created (Google only, no email/password identity) is
// signed out and deleted. Returns true when it was.
const NEW_ACCOUNT_MS = 10 * 60 * 1000;

export async function discardNewAccountWhileClosed(supabase: SupabaseClient): Promise<boolean> {
  if (isSignupOpen()) return false;
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return false;
  const createdAt = Date.parse(user.created_at);
  const isNew = Number.isFinite(createdAt) && Date.now() - createdAt < NEW_ACCOUNT_MS;
  const hasPassword = user.identities?.some((identity) => identity.provider === "email") ?? false;
  if (!isNew || hasPassword) return false;

  await supabase.auth.signOut();
  const { error } = await createAdminClient().auth.admin.deleteUser(user.id);
  if (error) console.error("[signup-gate] deleting a new Google account failed", error);
  return true;
}
