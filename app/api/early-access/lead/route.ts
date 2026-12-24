import { after, type NextRequest } from "next/server";
import * as Sentry from "@sentry/nextjs";
import { LEAD_CONSENT_VERSION, parseLead } from "@/lib/early-access/lead";
import { deviceFromUserAgent, logEarlyAccessEvent } from "@/lib/early-access/server";
import { submitEarlyAccessLead } from "@/lib/repositories/early-access";
import { createAdminClient } from "@/lib/supabase/admin";

// POST /api/early-access/lead — the early-access form on the landing page
// (landing-page.stugether.net, a separate origin): full name, email, phone and
// the consent box. Signups to the platform are closed (lib/auth/signup-gate.ts);
// this is how a student leaves their details until launch. The leads are read
// only by the stats dashboard (/api/early-access/stats, behind a password).
//
// The body is JSON sent as text/plain, so the cross-origin request needs no
// preflight (application/json works too, through OPTIONS). The answer is the
// same for a new lead and for an email we already have, so it doesn't tell
// anyone who is on the list.

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Access-Control-Max-Age": "86400",
};

function reply(body: { ok: true } | { ok: false; error: string }, status: number) {
  return Response.json(body, { status, headers: { ...CORS, "Cache-Control": "no-store" } });
}

export async function POST(request: NextRequest) {
  const userAgent = request.headers.get("user-agent") ?? "";

  const text = await request.text();
  let json: unknown = null;
  if (text.length <= 4000) {
    try {
      json = JSON.parse(text);
    } catch {
      // handled as invalid below
    }
  }

  const parsed = parseLead(json);
  const meta = (json ?? {}) as { visitor?: unknown; source?: unknown; form?: unknown };
  const visitor = typeof meta.visitor === "string" ? meta.visitor : null;
  const source = typeof meta.source === "string" ? meta.source : null;
  const log = (event: "lead_ok" | "lead_error", detail: string) =>
    after(() => logEarlyAccessEvent({ event, detail, visitor, source }, userAgent));

  if (!parsed.ok) {
    if (parsed.code === "bot") return reply({ ok: true }, 200);
    log("lead_error", parsed.code);
    return reply({ ok: false, error: parsed.code }, 400);
  }
  const { lead } = parsed;

  try {
    const result = await submitEarlyAccessLead(createAdminClient(), {
      name: lead.name,
      email: lead.email,
      phone: lead.phone,
      consentVersion: LEAD_CONSENT_VERSION,
      form: lead.form,
      source: lead.source,
      visitor: lead.visitor,
      device: deviceFromUserAgent(userAgent),
      marketing: lead.marketing,
    });
    log("lead_ok", result);
    return reply({ ok: true }, 200);
  } catch (err) {
    const { code, message } = (err ?? {}) as { code?: string; message?: string };
    if (message === "RATE_LIMITED") {
      log("lead_error", "rate_limited");
      return reply({ ok: false, error: "rate_limited" }, 429);
    }
    // PGRST202 / 42883: the function isn't there yet (the migration wasn't applied).
    if (code === "PGRST202" || code === "42883") {
      log("lead_error", "not_ready");
      return reply({ ok: false, error: "not_ready" }, 503);
    }
    Sentry.captureException(err);
    log("lead_error", "failed");
    return reply({ ok: false, error: "failed" }, 500);
  }
}

export function OPTIONS() {
  return new Response(null, { status: 204, headers: CORS });
}
