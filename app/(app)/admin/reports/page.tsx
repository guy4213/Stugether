import type { Metadata } from "next";
import Link from "next/link";
import { cn } from "cn";
import { ReportDetailsDialog } from "@/components/admin/report-details-dialog";
import { UserActiveToggle } from "@/components/admin/user-active-toggle";
import { Pill } from "@/components/ui/pill";
import { getAdminReports } from "@/lib/admin/queries";
import {
  REPORT_STATUSES,
  STATUS_LABEL,
  TARGET_LABEL,
  reasonLabel,
  type ReportStatus,
} from "@/lib/reports/reasons";
import { relativeTimeHe } from "@/lib/ui/format";

export const metadata: Metadata = { title: "ניהול · דיווחים" };

// "דיווחים" (CR 24.12.2026): every report on the site. The reported content is
// shown only after opening a report.
export default async function AdminReportsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const params = await searchParams;
  const status: ReportStatus | undefined =
    params.status === "all"
      ? undefined
      : (REPORT_STATUSES.find((s) => s === params.status) ?? "open");
  const reports = await getAdminReports(status);
  const filters = [...REPORT_STATUSES, "all"] as const;

  return (
    <section className="flex flex-col gap-4">
      <nav aria-label="סינון דיווחים" className="flex flex-wrap gap-2">
        {filters.map((f) => (
          <Link
            key={f}
            href={`/admin/reports?status=${f}`}
            aria-current={(status ?? "all") === f ? "page" : undefined}
            className={cn(
              "rounded-full border border-border px-4 py-1.5 text-sm",
              (status ?? "all") === f ? "bg-brand font-bold text-white" : "bg-white",
            )}
          >
            {f === "all" ? "הכל" : STATUS_LABEL[f]}
          </Link>
        ))}
      </nav>

      <div className="rounded-[22px] border border-border bg-white shadow-card">
        {reports.length === 0 ? (
          <p className="px-6 py-12 text-center text-muted-foreground">אין דיווחים</p>
        ) : (
          <ul className="divide-y divide-divider">
            {reports.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center gap-3 px-5 py-4 text-sm">
                <div className="flex min-w-0 grow flex-col gap-0.5">
                  <span className="font-semibold">{reasonLabel(r.reason)}</span>
                  <span className="text-muted-foreground">
                    {TARGET_LABEL[r.target_type]}
                    {r.targetName ? ` · ${r.targetName}` : ""}
                    {r.target_type !== "user" && r.target_label ? ` · ${r.target_label}` : ""}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    דיווח/ה: {r.reporterName} · {relativeTimeHe(r.created_at)}
                  </span>
                </div>
                <Pill tone={r.status === "open" ? "blue" : "neutral"}>
                  {STATUS_LABEL[r.status]}
                </Pill>
                <ReportDetailsDialog id={r.id} title={reasonLabel(r.reason)} status={r.status} />
                {r.target_user_id && r.targetActive !== null && (
                  <UserActiveToggle
                    userId={r.target_user_id}
                    name={r.targetName ?? "המשתמש/ת"}
                    isActive={r.targetActive}
                  />
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
