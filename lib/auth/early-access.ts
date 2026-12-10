// Early-access signups. The early-access landing page (early-access/, served at
// landing-page.stugether.net) links to /signup?early=1. After signing up there
// the student sees a thank-you message (components/auth/early-access-thanks.tsx)
// before the usual next step. Google sign-up leaves the page, so the flag goes
// on with it to /onboarding, which shows the same message.
//
// The landing page also adds ?src= (where the visitor came from, e.g. "qr")
// and ?vid= (its anonymous visitor id), so a signup is tied to the visit that
// led to it (lib/early-access/, the stats dashboard).

export const EARLY_ACCESS_PARAM = "early";
export const EARLY_ACCESS_SOURCE_PARAM = "src";
export const EARLY_ACCESS_VISITOR_PARAM = "vid";

export interface EarlyAccessContext {
  source: string | null;
  visitor: string | null;
}

export function isEarlyAccess(params: URLSearchParams): boolean {
  return params.get(EARLY_ACCESS_PARAM) === "1";
}

const TOKEN = /^[A-Za-z0-9._-]{1,64}$/;

function token(value: string | null | undefined): string | null {
  return value && TOKEN.test(value) ? value : null;
}

// Source and visitor id from a URL's query (?src= or ?utm_source=, ?vid=).
// Anything that isn't a short plain token is dropped.
export function earlyAccessContext(params: URLSearchParams): EarlyAccessContext {
  return {
    source: token(params.get(EARLY_ACCESS_SOURCE_PARAM) ?? params.get("utm_source")),
    visitor: token(params.get(EARLY_ACCESS_VISITOR_PARAM)),
  };
}

// A context from the client (a server action argument): the same check.
export function cleanEarlyAccessContext(context: unknown): EarlyAccessContext | null {
  if (!context || typeof context !== "object") return null;
  const { source, visitor } = context as Record<string, unknown>;
  return {
    source: typeof source === "string" ? token(source) : null,
    visitor: typeof visitor === "string" ? token(visitor) : null,
  };
}

// Where Google sign-up goes back to: /onboarding?early=1, with src and vid.
export function earlyAccessOnboardingPath(context: EarlyAccessContext): string {
  const params = new URLSearchParams({ [EARLY_ACCESS_PARAM]: "1" });
  if (context.source) params.set(EARLY_ACCESS_SOURCE_PARAM, context.source);
  if (context.visitor) params.set(EARLY_ACCESS_VISITOR_PARAM, context.visitor);
  return `/onboarding?${params}`;
}

// The early-access context of a ?next= path, if it is the onboarding path
// above (the OAuth callback); null for any other path.
export function earlyAccessFromNextPath(next: string | null): EarlyAccessContext | null {
  if (!next) return null;
  let url: URL;
  try {
    url = new URL(next, "http://localhost");
  } catch {
    return null;
  }
  if (url.pathname !== "/onboarding" || !isEarlyAccess(url.searchParams)) return null;
  return earlyAccessContext(url.searchParams);
}
