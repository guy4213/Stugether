import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { OnboardingClient } from "@/components/onboarding/onboarding-client";
import { EarlyAccessThanksOnArrival } from "@/components/auth/early-access-thanks";
import { EARLY_ACCESS_PARAM } from "@/lib/auth/early-access";
import { getCurrentUser } from "@/lib/auth/session";
import { getOnboardingData } from "@/lib/onboarding/queries";

export const metadata: Metadata = { title: "בואו נכיר" };

// The signup wizard (SPEC §4.1). Outside the (app) group: no top nav, and the
// (app) layout sends every student who hasn't finished it here. Demo mode
// shows a preview on the fixture catalog that saves nothing.
// ?early=1: a Google sign-up from the early-access landing page, which shows
// the thank-you message over the wizard.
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

  const early = (await searchParams)[EARLY_ACCESS_PARAM] === "1";

  return (
    <>
      <OnboardingClient userId={user.id} demo={!!user.demo} data={data} />
      {early && <EarlyAccessThanksOnArrival />}
    </>
  );
}
