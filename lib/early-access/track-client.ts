// Browser-only: funnel events from the app's early-access pages (/signup?early=1).
// The landing page (early-access/script.js) sends the same payload itself.

import { earlyAccessContext, type EarlyAccessContext } from "@/lib/auth/early-access";
import type { ClientEvent, TrackPayload } from "@/lib/early-access/events";

function newVisitorId(): string {
  return typeof crypto.randomUUID === "function"
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
}

// The page's src/vid. A visit that didn't come through the landing page (no
// ?vid=) gets an id that lasts until the page is closed: nothing is stored on
// the device.
let pageVisitor: string | null = null;

export function currentEarlyAccessContext(): EarlyAccessContext {
  const context = earlyAccessContext(new URLSearchParams(window.location.search));
  if (context.visitor) return context;
  try {
    // The id earlier versions kept in localStorage.
    localStorage.removeItem("stugether-vid");
  } catch {}
  pageVisitor ??= newVisitorId();
  return { ...context, visitor: pageVisitor };
}

function referrerHost(): string | null {
  try {
    const host = document.referrer ? new URL(document.referrer).hostname : "";
    return host && host !== window.location.hostname ? host : null;
  } catch {
    return null;
  }
}

// Fire and forget; a failure is silent.
export function trackEarlyAccess(event: ClientEvent, detail?: string): void {
  const context = currentEarlyAccessContext();
  const payload: TrackPayload = {
    event,
    detail: detail ?? null,
    visitor: context.visitor,
    source: context.source,
    referrer: referrerHost(),
  };
  const body = JSON.stringify(payload);
  const url = "/api/early-access/track";
  try {
    if (navigator.sendBeacon?.(url, new Blob([body], { type: "text/plain" }))) return;
  } catch {
    // fall through to fetch
  }
  void fetch(url, { method: "POST", body, keepalive: true }).catch(() => {});
}
