import type { SupabaseClient } from "@supabase/supabase-js";
import type { Attribution } from "@/lib/analytics/meta-pixel";

// Sign-up attribution (migration 20261230000001_signup_attribution.sql).

// claim_signup_conversion: the signed-in caller's account becomes a
// conversion, with the ad source its browser kept. True the first time only.
export async function claimSignupConversion(
  client: SupabaseClient,
  attribution: Attribution,
): Promise<boolean> {
  const { data, error } = await client.rpc("claim_signup_conversion", {
    p_attribution: attribution,
  });
  if (error) throw error;
  return data === true;
}
