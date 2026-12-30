import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SignupConversion } from "@/components/analytics/signup-conversion";
import { OnboardingClient } from "@/components/onboarding/onboarding-client";
import { EARLY_ACCESS_PARAM } from "@/lib/auth/early-access";
import { getCurrentUser } from "@/lib/auth/session";
import { getOnboardingData } from "@/lib/onboarding/queries";

export const metadata: Metadata = { title: "בואו נכיר" };

// The signup wizard (SPEC §4.1). Outside the (app) group: no top nav, and the
// (app) layout sends every student who hasn't finished it here.
// An early-access signup (?early=1 from the Google callback, or the account's
// early_access flag) sees the thank-you message when the wizard is complete.
export default async function OnboardingPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const data = await getOnboardingData(user.id, user.email);
  if (!data) redirect("/login");
  if (data.onboarded) redirect("/dashboard");

  const early = (await searchParams)[EARLY_ACCESS_PARAM] === "1" || !!user.earlyAccess;

  // Every new account starts here: the Meta Pixel conversion fires once.
  return (
    <>
      <SignupConversion />
      <OnboardingClient userId={user.id} data={data} earlyAccess={early} />
    </>
  );
}
