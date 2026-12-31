// Meta Pixel (CR 30.12.2026; "StuGether Meta Pixel and Events Spec", Upline
// Digital). Three events, in funnel order (ViewContent dropped 31.12.2026):
//   PageView              every page load and client-side route change
//                         (components/analytics/meta-pixel.tsx)
//   StartRegistration     first focus on a signup field or "המשך עם Google"
//   CompleteRegistration  a NEW account, once (claim_signup_conversion)
// Never on /login, a button click alone or a thank-you page.
//
// Client-side only. The base code loads only on stugether.net, so local runs
// and Vercel previews send nothing.

export const META_PIXEL_ID = "2756007871539415";

/** Hosts the pixel runs on (www.stugether.net, landing-page.stugether.net). */
export const META_PIXEL_HOST_RE = /(^|\.)stugether\.net$/;

type Fbq = (...args: unknown[]) => void;

// The base code loads after hydration, so a call can come first: it waits up
// to 10 seconds for the pixel (calls keep their order), then gives up.
function fbq(...args: unknown[]): void {
  const w = window as unknown as { fbq?: Fbq };
  if (typeof w.fbq === "function") return w.fbq(...args);
  if (!META_PIXEL_HOST_RE.test(window.location.hostname)) return;
  let tries = 0;
  const timer = window.setInterval(() => {
    if (typeof w.fbq === "function") {
      window.clearInterval(timer);
      w.fbq(...args);
    } else if (++tries >= 50) {
      window.clearInterval(timer);
    }
  }, 200);
}

export function trackPageView(): void {
  fbq("track", "PageView");
}

// --- Ad source (spec §2) -----------------------------------------------------
// Ad links carry utm_* and Meta adds fbclid. Each visit that has any of them
// replaces the set in localStorage (last touch, 31.12.2026); the conversion
// claim saves it on the new account (profiles.utm_*, fbclid, landing_at).

const ATTRIBUTION_KEY = "sg_attribution";
const ATTRIBUTION_KEYS = [
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_content",
  "utm_term",
  "fbclid",
] as const;

export type Attribution = Partial<Record<(typeof ATTRIBUTION_KEYS)[number] | "landing_at", string>>;

export function captureAttribution(): void {
  try {
    const params = new URLSearchParams(window.location.search);
    // Last touch: a visit with new ad parameters replaces the stored set
    // (whole, not merged, so an old utm_* never sits beside a new fbclid).
    if (!ATTRIBUTION_KEYS.some((k) => params.get(k))) return;
    const a: Attribution = {};
    for (const k of ATTRIBUTION_KEYS) {
      const v = params.get(k);
      if (v) a[k] = v.slice(0, 500);
    }
    a.landing_at = new Date().toISOString();
    localStorage.setItem(ATTRIBUTION_KEY, JSON.stringify(a));
  } catch {
    // Storage blocked: no attribution, the pixel still works.
  }
}

export function readAttribution(): Attribution {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(ATTRIBUTION_KEY) ?? "{}");
    return parsed && typeof parsed === "object" ? (parsed as Attribution) : {};
  } catch {
    return {};
  }
}

// --- StartRegistration (spec §3) -------------------------------------------
let started = false;

/** Once per page load: the first signup field focused, or the Google button. */
export function trackStartRegistration(method: "email" | "google"): void {
  if (started) return;
  started = true;
  fbq("trackCustom", "StartRegistration", { method });
}

// --- CompleteRegistration (spec §4) ----------------------------------------
export interface NewAccount {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  method: "email" | "google";
}

/**
 * Only after the server confirmed a new account (claim_signup_conversion
 * returned true). The localStorage key is a second guard on this device.
 */
export function trackCompleteRegistration(user: NewAccount): void {
  const key = `sg_reg_fired_${user.id}`;
  try {
    if (localStorage.getItem(key)) return;
    localStorage.setItem(key, "1");
  } catch {
    // Storage blocked: the server claim already makes it once per account.
  }
  // Advanced Matching: raw values, the pixel hashes them.
  fbq("init", META_PIXEL_ID, {
    em: user.email.trim().toLowerCase(),
    ...(user.firstName ? { fn: user.firstName.trim().toLowerCase() } : {}),
    ...(user.lastName ? { ln: user.lastName.trim().toLowerCase() } : {}),
    external_id: user.id,
  });
  fbq(
    "track",
    "CompleteRegistration",
    { content_name: "early_access", status: true, method: user.method },
    { eventID: `reg_${user.id}` },
  );
}
