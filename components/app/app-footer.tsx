"use client";

import { usePathname } from "next/navigation";
import { SiteFooter } from "@/components/app/site-footer";
import { ReportDialog } from "@/components/reports/report-dialog";

// A room or a private chat fills the screen down to its message box, so the
// footer steps aside there (the statement stays one click away in the user menu).
const HIDDEN_ON = [/^\/rooms\/[^/]+/, /^\/messages\/[^/]+/];

export function AppFooter() {
  const pathname = usePathname();
  if (HIDDEN_ON.some((re) => re.test(pathname))) return null;
  // Signed-in pages only: a report needs an account.
  return (
    <SiteFooter
      extra={
        <ReportDialog
          targetType="general"
          defaultReason="bug"
          trigger={
            <button
              type="button"
              className="inline-flex min-h-6 items-center rounded-sm font-medium text-foreground underline underline-offset-4 hover:text-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            >
              דיווח על תקלה
            </button>
          }
        />
      }
    />
  );
}
