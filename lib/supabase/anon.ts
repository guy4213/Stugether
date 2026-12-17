import "server-only";
import { createClient } from "@supabase/supabase-js";

// Server-side client with no session: the public (anon) role, for public RPCs
// (early-access tracking) that must work whatever the visitor's cookies hold.
export function createAnonClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
}
