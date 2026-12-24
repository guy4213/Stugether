import type { Metadata } from "next";
import {
  ActivityIcon,
  AlertTriangleIcon,
  MessageSquareIcon,
  SparklesIcon,
  UsersIcon,
  DoorOpenIcon,
} from "lucide-react";
import { StatTile } from "@/components/admin/stat-tile";
import { getAdminAuditLog, getAdminOverview } from "@/lib/admin/queries";
import { relativeTimeHe } from "@/lib/ui/format";

export const metadata: Metadata = { title: "ניהול · סקירה" };

const nf = new Intl.NumberFormat("he-IL");

const AUDIT_LABEL: Record<string, string> = {
  role_changed: "שינוי תפקיד",
  user_deactivated: "השבתת משתמש",
  user_activated: "הפעלת משתמש",
  room_closed: "סגירת חדר",
  ai_settings_changed: "שינוי הגדרות AI",
  report_viewed: "פתיחת דיווח",
  report_handled: "טיפול בדיווח",
  user_details_viewed: "צפייה בפרטי משתמש",
};

// "סטטיסטיקות" (SPEC §4.9): registered users, active in 7 days, rooms,
// messages, AI runs. Counts only — admin_global_stats never returns content.
export default async function AdminOverviewPage() {
  const [{ stats, usage }, log] = await Promise.all([getAdminOverview(), getAdminAuditLog()]);

  return (
    <div className="flex flex-col gap-5">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatTile label="משתמשים רשומים" value={nf.format(stats.usersTotal)} icon={UsersIcon} />
        <StatTile
          label="פעילים ב-7 ימים"
          value={nf.format(stats.usersActive7d)}
          icon={ActivityIcon}
          tone="success"
        />
        <StatTile
          label="חדרים"
          value={nf.format(stats.roomsTotal)}
          hint={`${nf.format(stats.roomsActive)} פעילים`}
          icon={DoorOpenIcon}
          tone="violet"
        />
        <StatTile
          label="הודעות"
          value={nf.format(stats.messagesTotal)}
          icon={MessageSquareIcon}
          tone="sky"
        />
        <StatTile
          label="ריצות AI"
          value={nf.format(stats.aiRunsTotal)}
          hint={`${nf.format(usage.runs)} ב-30 הימים האחרונים`}
          icon={SparklesIcon}
          tone="teal"
        />
        <StatTile
          label="ריצות AI שנכשלו"
          value={nf.format(stats.aiRunsFailed)}
          icon={AlertTriangleIcon}
          tone="rose"
        />
      </div>

      <section className="rounded-[22px] border border-border bg-white p-5 shadow-card">
        <h2 className="mb-3 text-lg font-bold">יומן פעולות ניהול</h2>
        {log.length === 0 ? (
          <p className="text-sm text-muted-foreground">אין פעולות עדיין</p>
        ) : (
          <ul className="divide-y divide-divider text-sm">
            {log.map((row) => (
              <li key={row.id} className="flex flex-wrap justify-between gap-2 py-2">
                <span>
                  <b>{row.actorName}</b> · {AUDIT_LABEL[row.action] ?? row.action}
                  {row.targetName ? ` · ${row.targetName}` : ""}
                </span>
                <span className="text-muted-foreground">{relativeTimeHe(row.created_at)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
