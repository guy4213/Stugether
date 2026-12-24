import type { SupabaseClient } from "@supabase/supabase-js";

// Account deletion, consents and the daily cleanup
// (20261224000003_account_deletion_consents.sql). Business errors come back
// with the code as the message (LAST_ADMIN, NOT_ALLOWED).

export async function requestAccountDeletion(client: SupabaseClient): Promise<void> {
  const { error } = await client.rpc("request_account_deletion");
  if (error) throw error;
}

export async function cancelAccountDeletion(client: SupabaseClient): Promise<void> {
  const { error } = await client.rpc("cancel_account_deletion");
  if (error) throw error;
}

export async function setMarketingConsent(client: SupabaseClient, consent: boolean): Promise<void> {
  const { error } = await client.rpc("set_marketing_consent", { p_consent: consent });
  if (error) throw error;
}

// The three below need the service-role client (the daily cron).

export async function listAccountsDueForDeletion(
  admin: SupabaseClient,
  requestedBefore: Date,
  limit = 100,
): Promise<string[]> {
  const { data, error } = await admin
    .from("profiles")
    .select("id")
    .lt("deletion_requested_at", requestedBefore.toISOString())
    .is("deleted_at", null)
    .order("deletion_requested_at")
    .limit(limit);
  if (error) throw error;
  return data.map((row) => row.id as string);
}

// Removes the auth user; the database trigger clears the personal data.
export async function deleteAuthUser(admin: SupabaseClient, userId: string): Promise<void> {
  const { error } = await admin.auth.admin.deleteUser(userId);
  if (error) throw error;
}

export async function purgeDeletedMessages(admin: SupabaseClient): Promise<number> {
  const { data, error } = await admin.rpc("purge_deleted_messages");
  if (error) throw error;
  return Number(data);
}
