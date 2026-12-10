import { after, type NextRequest } from "next/server";
import { trackPayloadSchema } from "@/lib/early-access/events";
import { logEarlyAccessEvent } from "@/lib/early-access/server";

// POST /api/early-access/track — funnel events from the early-access landing
// page (landing-page.stugether.net, a separate origin) and from
// /signup?early=1. The body is JSON sent as text/plain (navigator.sendBeacon),
// so there is no CORS preflight. Always 204: the page never waits on it, and
// a bad payload is simply dropped. Bots are filtered in logEarlyAccessEvent.

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Access-Control-Max-Age": "86400",
};

function noContent() {
  return new Response(null, { status: 204, headers: CORS });
}

export async function POST(request: NextRequest) {
  const text = await request.text();
  if (text.length > 2000) return noContent();

  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    return noContent();
  }
  const parsed = trackPayloadSchema.safeParse(json);
  if (!parsed.success) return noContent();

  const { event, detail, visitor, source, referrer } = parsed.data;
  const userAgent = request.headers.get("user-agent") ?? "";
  after(() => logEarlyAccessEvent({ event, detail, visitor, source, referrer }, userAgent));
  return noContent();
}

export function OPTIONS() {
  return noContent();
}
