// Early-access accounts wait for the launch (CR 30.12.2026): an account that
// signed up from the early-access landing page (user metadata early_access,
// lib/auth/early-access.ts) sees the thank-you message and cannot enter the
// platform until EARLY_ACCESS_OPEN=1 is set in Vercel at launch. Regular
// signups (testers, /signup without ?early=1) are not affected.

export function isEarlyAccessLocked(): boolean {
  return process.env.EARLY_ACCESS_OPEN !== "1";
}

/** Where a waiting early-access account goes after "סיום" (and on sign-out). */
export const EARLY_ACCESS_LANDING_URL = "https://landing-page.stugether.net";

export const EARLY_ACCESS_WAIT_PATH = "/early-access";
