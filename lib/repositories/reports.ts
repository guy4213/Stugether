import type { SupabaseClient } from "@supabase/supabase-js";
import type { ReportReason, ReportStatus, ReportTargetType } from "@/lib/reports/reasons";

// Reports and the admin audit log (20261224000002). Students can only write
// through submit_report; reading is Super Admin only (RLS).

export async function submitReport(
  client: SupabaseClient,
  input: {
    targetType: ReportTargetType;
    targetId: string | null;
    reason: ReportReason;
    detail: string | null;
  },
): Promise<void> {
  const { error } = await client.rpc("submit_report", {
    p_target_type: input.targetType,
    p_target_id: input.targetId,
    p_reason: input.reason,
    p_detail: input.detail,
  });
  if (error) throw error;
}

export interface ReportRow {
  id: string;
  reporter_id: string | null;
  target_type: ReportTargetType;
  target_user_id: string | null;
  room_id: string | null;
  target_label: string | null;
  reason: string;
  status: ReportStatus;
  handled_by: string | null;
  handled_at: string | null;
  created_at: string;
}

// The content columns are not granted: see openReport().
const COLUMNS =
  "id, reporter_id, target_type, target_user_id, room_id, target_label, reason, status, handled_by, handled_at, created_at";

export async function listReports(
  client: SupabaseClient,
  status?: ReportStatus,
): Promise<ReportRow[]> {
  let query = client
    .from("reports")
    .select(COLUMNS)
    .order("created_at", { ascending: false })
    .limit(200);
  if (status) query = query.eq("status", status);
  const { data, error } = await query;
  if (error) throw error;
  return data as ReportRow[];
}

export async function countOpenReports(client: SupabaseClient): Promise<number> {
  const { count, error } = await client
    .from("reports")
    .select("id", { count: "exact", head: true })
    .eq("status", "open");
  if (error) throw error;
  return count ?? 0;
}

export interface ReportContent {
  detail: string | null;
  content_snapshot: string | null;
  admin_note: string | null;
}

// Recorded in the audit log by the RPC.
export async function openReport(client: SupabaseClient, id: string): Promise<ReportContent> {
  const { data, error } = await client.rpc("admin_open_report", { p_report_id: id });
  if (error) throw error;
  return data as ReportContent;
}

export async function handleReport(
  client: SupabaseClient,
  id: string,
  status: ReportStatus,
  note: string,
): Promise<void> {
  const { error } = await client.rpc("admin_handle_report", {
    p_report_id: id,
    p_status: status,
    p_note: note,
  });
  if (error) throw error;
}

export async function logUserView(client: SupabaseClient, userId: string): Promise<void> {
  const { error } = await client.rpc("admin_log_user_view", { p_user_id: userId });
  if (error) throw error;
}

export interface AuditRow {
  id: number;
  actor_id: string | null;
  action: string;
  target_id: string | null;
  created_at: string;
}

export async function listAuditLog(client: SupabaseClient, limit = 30): Promise<AuditRow[]> {
  const { data, error } = await client
    .from("admin_audit_log")
    .select("id, actor_id, action, target_id, created_at")
    .order("id", { ascending: false })
    .limit(limit);
  if (error) throw error;
  return data as AuditRow[];
}

// Names for the admin screens (admins may read the profiles table).
export async function listProfileNames(
  client: SupabaseClient,
  ids: string[],
): Promise<Map<string, { name: string; isActive: boolean }>> {
  if (ids.length === 0) return new Map();
  const { data, error } = await client
    .from("profiles")
    .select("id, full_name, is_active")
    .in("id", ids);
  if (error) throw error;
  return new Map(
    (data as { id: string; full_name: string; is_active: boolean }[]).map((p) => [
      p.id,
      { name: p.full_name, isActive: p.is_active },
    ]),
  );
}
