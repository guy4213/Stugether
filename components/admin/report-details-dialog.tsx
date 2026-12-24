"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { handleReportAction, openReportAction } from "@/lib/reports/actions";
import { REPORT_STATUSES, STATUS_LABEL, type ReportStatus } from "@/lib/reports/reasons";
import type { ReportContent } from "@/lib/repositories/reports";

// The reported content is fetched only when the report is opened, and that
// opening is recorded.
export function ReportDetailsDialog({
  id,
  title,
  status,
}: {
  id: string;
  title: string;
  status: ReportStatus;
}) {
  const router = useRouter();
  const [content, setContent] = useState<ReportContent | null>(null);
  const [next, setNext] = useState<ReportStatus>(status);
  const [note, setNote] = useState("");
  const [pending, startTransition] = useTransition();

  function open() {
    startTransition(async () => {
      const result = await openReportAction(id);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      setNext(status === "open" ? "handled" : status);
      setNote(result.content.admin_note ?? "");
      setContent(result.content);
    });
  }

  function save() {
    startTransition(async () => {
      const result = await handleReportAction(id, next, note);
      if (!result.ok) {
        toast.error(result.error ?? "השמירה נכשלה");
        return;
      }
      toast.success("נשמר");
      setContent(null);
      router.refresh();
    });
  }

  return (
    <>
      <Button variant="quiet" size="xs" className="h-8 px-3" disabled={pending} onClick={open}>
        פתיחה
      </Button>
      <Dialog open={content !== null} onOpenChange={(o) => !o && setContent(null)}>
        <DialogContent className="max-h-[85dvh] gap-4 overflow-y-auto rounded-[24px] p-6 sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold">{title}</DialogTitle>
            <DialogDescription>פתיחת דיווח נרשמת ביומן הפעולות.</DialogDescription>
          </DialogHeader>
          {content && (
            <div className="flex flex-col gap-3 text-sm">
              <div className="flex flex-col gap-1">
                <span className="font-semibold">פירוט המדווח/ת</span>
                <p className="whitespace-pre-wrap">{content.detail ?? "לא נוסף פירוט"}</p>
              </div>
              {content.content_snapshot && (
                <div className="flex flex-col gap-1">
                  <span className="font-semibold">התוכן שדווח</span>
                  <p className="rounded-[12px] bg-surface-2 p-3 [overflow-wrap:anywhere] whitespace-pre-wrap">
                    {content.content_snapshot}
                  </p>
                </div>
              )}
              <label className="flex flex-col gap-1.5 font-semibold">
                סטטוס
                <select
                  value={next}
                  onChange={(e) => setNext(e.target.value as ReportStatus)}
                  className="h-11 rounded-[12px] border border-input bg-white px-3 font-normal"
                >
                  {REPORT_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {STATUS_LABEL[s]}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex flex-col gap-1.5 font-semibold">
                הערת טיפול
                <Textarea
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  maxLength={1000}
                  rows={2}
                  className="rounded-[12px] font-normal"
                />
              </label>
              <Button variant="brand" size="md" disabled={pending} onClick={save}>
                שמירה
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
