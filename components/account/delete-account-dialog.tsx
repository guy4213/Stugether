"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Trash2Icon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { deleteMyAccount } from "@/lib/account/actions";
import { DELETION_CONFIRM_WORD, DELETION_GRACE_DAYS } from "@/lib/account/constants";

export function DeleteAccountDialog() {
  const [confirmation, setConfirmation] = useState("");
  const [isPending, startTransition] = useTransition();
  const confirmed = confirmation.trim() === DELETION_CONFIRM_WORD;

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!confirmed) return;
    startTransition(async () => {
      // Success redirects to /account-deletion.
      const result = await deleteMyAccount(confirmation);
      if (result && !result.ok) toast.error(result.error);
    });
  }

  return (
    <Dialog onOpenChange={() => setConfirmation("")}>
      <DialogTrigger asChild>
        <button
          type="button"
          className="flex h-11 items-center justify-center gap-2 rounded-[15px] text-sm font-medium text-muted-foreground underline underline-offset-4 hover:text-destructive focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        >
          <Trash2Icon className="size-4" aria-hidden />
          מחיקת החשבון
        </button>
      </DialogTrigger>
      <DialogContent>
        <form onSubmit={submit} className="space-y-4">
          <DialogHeader>
            <DialogTitle>מחיקת החשבון</DialogTitle>
            <DialogDescription>
              החשבון יושבת מיד ויימחק לצמיתות אחרי {DELETION_GRACE_DAYS} יום. עד אז אפשר להתחבר
              ולשחזר אותו.
            </DialogDescription>
          </DialogHeader>
          <ul className="list-disc space-y-1 ps-5 text-sm text-muted-foreground">
            <li>תצאו מכל חדרי הלימוד, וגם אחרי שחזור לא תחזרו אליהם.</li>
            <li>חדרים בניהולכם עם משתתפים נוספים יעברו לאחד מהם.</li>
            <li>הפרטים האישיים יימחקו. הודעות ששלחתם יישארו תחת &quot;משתמש שנמחק&quot;.</li>
          </ul>
          <div className="space-y-1.5">
            <Label htmlFor="delete-confirm">
              להמשך, הקלידו את המילה &quot;{DELETION_CONFIRM_WORD}&quot;
            </Label>
            <Input
              id="delete-confirm"
              autoComplete="off"
              value={confirmation}
              onChange={(e) => setConfirmation(e.target.value)}
            />
          </div>
          <DialogFooter>
            <Button type="submit" variant="destructive" disabled={!confirmed || isPending}>
              {isPending ? "שולחים..." : "מחיקת החשבון"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
