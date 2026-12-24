import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthShell } from "@/components/auth/auth-shell";
import { RestoreAccount } from "@/components/account/restore-account";
import { getCurrentUser } from "@/lib/auth/session";
import { getCachedOwnProfile } from "@/lib/app/cached";
import { DELETION_GRACE_DAYS } from "@/lib/account/constants";

export const metadata: Metadata = { title: "החשבון בתהליך מחיקה" };

// Where an account with a pending deletion request lands: it can restore
// itself or sign out, nothing else.
export default async function AccountDeletionPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const profile = await getCachedOwnProfile(user.id);
  if (!profile?.deletion_requested_at) redirect("/dashboard");

  const deleteOn = new Date(
    new Date(profile.deletion_requested_at).getTime() + DELETION_GRACE_DAYS * 86_400_000,
  );
  const date = new Intl.DateTimeFormat("he-IL", {
    dateStyle: "long",
    timeZone: "Asia/Jerusalem",
  }).format(deleteOn);

  return (
    <AuthShell title="החשבון בתהליך מחיקה" subtitle={`הוא יימחק לצמיתות ב-${date}`}>
      <RestoreAccount />
    </AuthShell>
  );
}
