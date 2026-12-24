import { timingSafeEqual } from "node:crypto";
import type { NextRequest } from "next/server";
import { runDailyCleanup } from "@/lib/account/daily";

// Called once a day by Vercel Cron (vercel.json), which sends
// "Authorization: Bearer $CRON_SECRET". Without the variable the route is off.

function authorized(request: NextRequest): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const given = Buffer.from(request.headers.get("authorization") ?? "");
  const expected = Buffer.from(`Bearer ${secret}`);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

export async function GET(request: NextRequest) {
  if (!authorized(request)) return new Response("Unauthorized", { status: 401 });
  return Response.json(await runDailyCleanup(), { headers: { "Cache-Control": "no-store" } });
}
