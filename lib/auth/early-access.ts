// Early-access signups. The early-access landing page (early-access/, served at
// landing-page.stugether.net) links to /signup?early=1. After signing up there
// the student sees a thank-you message (components/auth/early-access-thanks.tsx)
// before the usual next step. Google sign-up leaves the page, so the flag goes
// on with it to /onboarding, which shows the same message.

export const EARLY_ACCESS_PARAM = "early";

export const EARLY_ACCESS_ONBOARDING = `/onboarding?${EARLY_ACCESS_PARAM}=1`;

export function isEarlyAccess(params: URLSearchParams): boolean {
  return params.get(EARLY_ACCESS_PARAM) === "1";
}
