"use client";

import { useState, useTransition, type ReactNode } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { submitReportAction } from "@/lib/reports/actions";
import { REPORT_REASONS, type ReportReason, type ReportTargetType } from "@/lib/reports/reasons";

// "דווח" (CR 24.12.2026): one dialog for a user, a room, a message or a general
// problem. `trigger` is the button that opens it.
export function ReportDialog({
  targetType,
  targetId = null,
  defaultReason,
  trigger,
}: {
  targetType: ReportTargetType;
  targetId?: string | null;
  defaultReason?: ReportReason;
  trigger: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<ReportReason | "">(defaultReason ?? "");
  const [detail, setDetail] = useState("");
  const [pending, startTransition] = useTransition();
  const isMessage = targetType === "room_message" || targetType === "direct_message";

  function send() {
    if (!reason) return;
    startTransition(async () => {
      const result = await submitReportAction({ targetType, targetId, reason, detail });
      if (!result.ok) {
        toast.error(result.error ?? "הדיווח לא נשלח");
        return;
      }
      toast.success("הדיווח נשלח לצוות. תודה");
      setOpen(false);
      setDetail("");
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-h-[85dvh] gap-4 overflow-y-auto rounded-[24px] p-6 sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-lg font-bold">דיווח</DialogTitle>
          <DialogDescription>
            {isMessage
              ? "ההודעה שדיווחת עליה תועבר לצוות האתר לבדיקה."
              : "הדיווח מגיע לצוות האתר בלבד."}
          </DialogDescription>
        </DialogHeader>
        <form
          className="flex flex-col gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            send();
          }}
        >
          <label className="flex flex-col gap-1.5 text-sm font-semibold">
            סיבת הדיווח
            <select
              required
              value={reason}
              onChange={(e) => setReason(e.target.value as ReportReason)}
              className="h-11 rounded-[12px] border border-input bg-white px-3 text-sm font-normal"
            >
              <option value="" disabled>
                בחירת סיבה
              </option>
              {REPORT_REASONS.map(([code, label]) => (
                <option key={code} value={code}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1.5 text-sm font-semibold">
            פירוט (לא חובה)
            <Textarea
              value={detail}
              onChange={(e) => setDetail(e.target.value)}
              maxLength={1000}
              rows={3}
              className="rounded-[12px] font-normal"
            />
          </label>
          <Button type="submit" variant="brand" size="md" disabled={pending || !reason}>
            שליחת הדיווח
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
