import type { SupabaseClient } from "@supabase/supabase-js";
import type { EarlyAccessEvent } from "@/lib/early-access/events";

// Early-access tracking (migration 20261207000001_early_access_tracking.sql)
// and leads (20261209000001_early_access_leads.sql). The tables are never read
// or written directly: RPCs only.

export interface EarlyAccessEventInput {
  event: EarlyAccessEvent;
  detail?: string | null;
  visitor?: string | null;
  source?: string | null;
  device?: "mobile" | "tablet" | "desktop" | null;
  referrer?: string | null;
}

// track_early_access_event: anon + authenticated.
export async function trackEarlyAccessEvent(
  client: SupabaseClient,
  input: EarlyAccessEventInput,
): Promise<void> {
  const { error } = await client.rpc("track_early_access_event", {
    p_event: input.event,
    p_detail: input.detail ?? null,
    p_visitor: input.visitor ?? null,
    p_source: input.source ?? null,
    p_device: input.device ?? null,
    p_referrer: input.referrer ?? null,
  });
  if (error) throw error;
}

export type EarlyAccessSignupResult = "new" | "existing" | "already";

// record_early_access_signup: the signed-in caller (a client with the user's
// session) signed up through the early-access flow.
export async function recordEarlyAccessSignup(
  client: SupabaseClient,
  input: { method: "email" | "google"; source: string | null; visitor: string | null },
): Promise<EarlyAccessSignupResult> {
  const { data, error } = await client.rpc("record_early_access_signup", {
    p_method: input.method,
    p_source: input.source,
    p_visitor: input.visitor,
  });
  if (error) throw error;
  return data as EarlyAccessSignupResult;
}

export interface EarlyAccessFunnel {
  views: number;
  visitors: number;
  scrolled_half: number;
  reached_end: number;
  cta: number;
  signup_page: number;
  attempted: number;
  failed: number;
  signups: number;
  existing: number;
  confirmed: number;
  onboarded: number;
}

export interface EarlyAccessSignup {
  created_at: string;
  email: string | null;
  full_name: string | null;
  method: "email" | "google";
  source: string | null;
  existing_account: boolean;
  email_confirmed_at: string | null;
  onboarded_at: string | null;
  last_sign_in_at: string | null;
}

export interface EarlyAccessStats {
  since: string;
  until: string;
  generated_at: string;
  funnel: EarlyAccessFunnel;
  events: { event: EarlyAccessEvent; detail: string | null; total: number; visitors: number }[];
  daily: {
    day: string;
    views: number;
    visitors: number;
    cta: number;
    signup_page: number;
    errors: number;
    signups: number;
  }[];
  sources: { source: string; views: number; visitors: number; cta: number; signups: number }[];
  devices: { device: string; views: number; visitors: number }[];
  referrers: { referrer: string; views: number }[];
  hours: { hour: number; views: number }[];
  signups: EarlyAccessSignup[];
}

// early_access_stats(p_days): service_role only (the admin client), behind
// the dashboard password in /api/early-access/stats. days null = all time.
export async function getEarlyAccessStats(
  client: SupabaseClient,
  days: number | null,
): Promise<EarlyAccessStats> {
  const { data, error } = await client.rpc("early_access_stats", { p_days: days });
  if (error) throw error;
  return data as EarlyAccessStats;
}

export interface EarlyAccessLeadInput {
  name: string;
  email: string;
  phone: string;
  consentVersion: string;
  form: "hero" | "dialog" | null;
  source: string | null;
  visitor: string | null;
  device: "mobile" | "tablet" | "desktop" | null;
  marketing: boolean;
}

// submit_early_access_lead: service_role only (the admin client), called by
// /api/early-access/lead after it validated the form. 'existing' = the email
// was already a lead (nothing changed). Throws RATE_LIMITED / INVALID_ARGUMENT
// as a Postgres error (message = the code).
export async function submitEarlyAccessLead(
  client: SupabaseClient,
  input: EarlyAccessLeadInput,
): Promise<"new" | "existing"> {
  const { data, error } = await client.rpc("submit_early_access_lead", {
    p_name: input.name,
    p_email: input.email,
    p_phone: input.phone,
    p_consent_text: input.consentVersion,
    p_form: input.form,
    p_source: input.source,
    p_visitor: input.visitor,
    p_device: input.device,
    p_marketing: input.marketing,
  });
  if (error) throw error;
  return data as "new" | "existing";
}

export interface EarlyAccessLead {
  created_at: string;
  full_name: string;
  email: string;
  phone: string;
  source: string | null;
  form: "hero" | "dialog" | null;
  device: "mobile" | "tablet" | "desktop" | null;
  consent_at: string;
}

export interface EarlyAccessLeads {
  total: number;
  in_range: number;
  daily: { day: string; leads: number }[];
  sources: { source: string; leads: number }[];
  forms: { form: string; leads: number }[];
  leads: EarlyAccessLead[];
}

// early_access_leads(p_days): service_role only, behind the dashboard password.
export async function getEarlyAccessLeads(
  client: SupabaseClient,
  days: number | null,
): Promise<EarlyAccessLeads> {
  const { data, error } = await client.rpc("early_access_leads", { p_days: days });
  if (error) throw error;
  return data as EarlyAccessLeads;
}
