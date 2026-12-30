"use server";

import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { claimSignupConversion as claimRpc } from "@/lib/repositories/attribution";
import type { NewAccount } from "@/lib/analytics/meta-pixel";

const short = z.string().max(500).optional();
const AttributionSchema = z
  .object({
    utm_source: short,
    utm_medium: short,
    utm_campaign: short,
    utm_content: short,
    utm_term: short,
    fbclid: short,
    landing_at: short,
  })
  .catch({});

/**
 * claimSignupConversion(attribution) — called from the onboarding wizard, where
 * every new account lands first (email with a session, after confirming the
 * email, or Google). Returns the details for CompleteRegistration only the
 * first time for an account created after the pixel went in; null otherwise
 * (an existing account, a second tab, another device).
 */
export async function claimSignupConversion(attribution: unknown): Promise<NewAccount | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user?.email) return null;
  const user = data.user;

  const first = await claimRpc(supabase, AttributionSchema.parse(attribution)).catch(
    (err: unknown) => {
      console.error("[meta-pixel] claiming the conversion failed", err);
      return false;
    },
  );
  if (!first) return null;

  const google = user.app_metadata?.provider === "google";
  // An email signup has no real name yet (the wizard asks for it); Google's
  // is the person's own.
  const name = google ? String(user.user_metadata?.full_name ?? "").trim() : "";
  const [firstName = "", ...rest] = name.split(/\s+/).filter(Boolean);
  return {
    id: user.id,
    email: user.email!,
    firstName,
    lastName: rest.join(" "),
    method: google ? "google" : "email",
  };
}
