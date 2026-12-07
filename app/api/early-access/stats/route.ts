import { createHash, timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import * as Sentry from "@sentry/nextjs";
import { createAdminClient } from "@/lib/supabase/admin";
import { getEarlyAccessStats } from "@/lib/repositories/early-access";

// GET /api/early-access/stats?days=7|30|...|all — the early-access stats
// dashboard (early-access-stats/, its own Vercel project and address). It
// returns the registrants' emails, so it is behind a password: the
// EARLY_ACCESS_STATS_PASSWORD env var, sent as "Authorization: Bearer ...".
// Without the env var the endpoint is off. The dashboard is on another
// origin; there are no cookies, so any origin may call it with the password.

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Authorization",
  "Access-Control-Max-Age": "86400",
};

function reply(body: unknown, status: number) {
  return NextResponse.json(body, {
    status,
    headers: { ...CORS, "Cache-Control": "no-store", "X-Robots-Tag": "noindex" },
  });
}

function digest(value: string): Buffer {
  return createHash("sha256").update(value).digest();
}

function passwordMatches(header: string | null, expected: string): boolean {
  const given = header?.startsWith("Bearer ") ? header.slice("Bearer ".length) : "";
  return timingSafeEqual(digest(given), digest(expected));
}

// "all" (or nothing) = since the first event; otherwise 1-365 days.
function parseDays(value: string | null): number | null {
  if (!value || value === "all") return null;
  const days = Number.parseInt(value, 10);
  return Number.isFinite(days) ? Math.min(Math.max(days, 1), 365) : null;
}

export async function GET(request: NextRequest) {
  const expected = process.env.EARLY_ACCESS_STATS_PASSWORD;
  if (!expected) return reply({ error: "not_configured" }, 503);

  if (!passwordMatches(request.headers.get("authorization"), expected)) {
    // Slows down guessing.
    await new Promise((resolve) => setTimeout(resolve, 600));
    return reply({ error: "unauthorized" }, 401);
  }

  try {
    const stats = await getEarlyAccessStats(
      createAdminClient(),
      parseDays(request.nextUrl.searchParams.get("days")),
    );
    return reply(stats, 200);
  } catch (err) {
    // PGRST202: the function isn't there yet (the migration wasn't applied).
    const code = (err as { code?: string } | null)?.code;
    if (code === "PGRST202" || code === "42883") return reply({ error: "not_ready" }, 503);
    Sentry.captureException(err);
    return reply({ error: "failed" }, 500);
  }
}

export function OPTIONS() {
  return new Response(null, { status: 204, headers: CORS });
}
