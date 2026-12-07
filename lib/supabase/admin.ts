import "server-only";
import { createClient } from "@supabase/supabase-js";

// Service-role client — bypasses RLS. Use only for AI message writes, for
// reading invitees' email addresses (auth.users) in lib/email/invitations.ts,
// and for the early-access stats (/api/early-access/stats, behind a password).
export function createAdminClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
}
