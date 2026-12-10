import { z } from "zod";

// Early-access funnel events — the lists in
// supabase/migrations/20261207000001_early_access_tracking.sql and
// 20261209000001_early_access_leads.sql.
// Client events come from the landing page (early-access/script.js) and the
// signup page through POST /api/early-access/track; server events are logged
// by the signup action and the OAuth callback (./server.ts).

export const CLIENT_EVENTS = [
  "landing_view",
  "landing_scroll",
  "landing_cta",
  "landing_video",
  "landing_faq",
  "signup_view",
  "signup_error",
  "google_click",
  "lead_start",
] as const;

export const SERVER_EVENTS = [
  "signup_ok",
  "signup_error",
  "google_ok",
  "google_error",
  "lead_ok",
  "lead_error",
] as const;

export type ClientEvent = (typeof CLIENT_EVENTS)[number];
export type EarlyAccessEvent = ClientEvent | (typeof SERVER_EVENTS)[number];

// What a page posts to /api/early-access/track (sent as text/plain, so a
// cross-origin beacon needs no preflight). The database trims every field to
// a short token again.
export const trackPayloadSchema = z.object({
  event: z.enum(CLIENT_EVENTS),
  detail: z.string().max(100).nullish(),
  visitor: z.string().max(100).nullish(),
  source: z.string().max(100).nullish(),
  referrer: z.string().max(300).nullish(),
});

export type TrackPayload = z.infer<typeof trackPayloadSchema>;
