"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/auth/session";
import { requireSuperAdmin } from "@/lib/admin/queries";
import {
  handleReport,
  openReport,
  submitReport,
  type ReportContent,
} from "@/lib/repositories/reports";
import { REASON_CODES, REPORT_STATUSES, TARGET_TYPES } from "@/lib/reports/reasons";

type Result = { ok: boolean; error?: string };

const ERRORS: Record<string, string> = {
  ALREADY_REPORTED: "כבר דיווחת על זה, והדיווח בטיפול",
  REPORT_LIMIT: "הגעת למכסת הדיווחים היומית. אפשר לנסות שוב מחר",
  CANNOT_REPORT_SELF: "אי אפשר לדווח על עצמך",
  TARGET_NOT_FOUND: "התוכן כבר לא זמין",
};

const reportSchema = z.object({
  targetType: z.enum(TARGET_TYPES),
  targetId: z.guid().nullable(),
  reason: z.enum(REASON_CODES),
  detail: z.string().trim().max(1000),
});

export async function submitReportAction(input: z.input<typeof reportSchema>): Promise<Result> {
  const parsed = reportSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "ערך לא תקין" };
  if (!(await getCurrentUser())) return { ok: false, error: "יש להתחבר מחדש" };
  const supabase = await createClient();
  try {
    await submitReport(supabase, { ...parsed.data, detail: parsed.data.detail || null });
  } catch (err) {
    const message = (err as { message?: string } | null)?.message ?? "";
    const code = Object.keys(ERRORS).find((c) => message.includes(c));
    return { ok: false, error: code ? ERRORS[code] : "הדיווח לא נשלח, נסו שוב" };
  }
  return { ok: true };
}

export async function openReportAction(
  id: string,
): Promise<{ ok: true; content: ReportContent } | { ok: false; error: string }> {
  if (!z.guid().safeParse(id).success || !(await requireSuperAdmin())) {
    return { ok: false, error: "אין הרשאה" };
  }
  try {
    return { ok: true, content: await openReport(await createClient(), id) };
  } catch {
    return { ok: false, error: "טעינת הדיווח נכשלה" };
  }
}

export async function handleReportAction(
  id: string,
  status: string,
  note: string,
): Promise<Result> {
  const parsed = z
    .object({
      id: z.guid(),
      status: z.enum(REPORT_STATUSES),
      note: z.string().trim().max(1000),
    })
    .safeParse({ id, status, note });
  if (!parsed.success) return { ok: false, error: "ערך לא תקין" };
  if (!(await requireSuperAdmin())) return { ok: false, error: "אין הרשאה" };
  try {
    await handleReport(await createClient(), parsed.data.id, parsed.data.status, parsed.data.note);
  } catch {
    return { ok: false, error: "השמירה נכשלה" };
  }
  revalidatePath("/admin", "layout");
  return { ok: true };
}
