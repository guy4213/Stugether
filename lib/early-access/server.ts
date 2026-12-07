import "server-only";
import { createAnonClient } from "@/lib/supabase/anon";
import { trackEarlyAccessEvent, type EarlyAccessEventInput } from "@/lib/repositories/early-access";

// Link previews, crawlers and headless browsers are not visitors.
const BOT_RE =
  /bot|crawl|spider|slurp|preview|facebookexternalhit|whatsapp\/|headless|lighthouse|pingdom|curl|wget|python-requests/i;

export function isBot(userAgent: string): boolean {
  return !userAgent || BOT_RE.test(userAgent);
}

export function deviceFromUserAgent(userAgent: string): "mobile" | "tablet" | "desktop" {
  if (/ipad|tablet|playbook|silk|android(?!.*mobile)/i.test(userAgent)) return "tablet";
  if (/mobi|iphone|ipod|android|blackberry|opera mini|iemobile/i.test(userAgent)) return "mobile";
  return "desktop";
}

// Records one funnel event. Never throws: tracking must not break a page, a
// signup or a sign-in (before the migration is applied the RPC is missing).
export async function logEarlyAccessEvent(
  input: Omit<EarlyAccessEventInput, "device">,
  userAgent: string,
): Promise<void> {
  if (isBot(userAgent)) return;
  try {
    await trackEarlyAccessEvent(createAnonClient(), {
      ...input,
      device: deviceFromUserAgent(userAgent),
    });
  } catch (err) {
    console.error("[early-access] tracking failed", input.event, err);
  }
}
