"use client";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

// The thank-you message for an early-access signup (lib/auth/early-access.ts),
// shown when the signup wizard is complete (components/onboarding). The text
// is the client's (30.12.2026). Closing it in any way calls onDone: the account
// waits for the launch (lib/auth/early-access-gate.ts).
export function EarlyAccessThanks({ open, onDone }: { open: boolean; onDone: () => void }) {
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) onDone();
      }}
    >
      <DialogContent className="gap-3 p-6 sm:max-w-md">
        <DialogHeader className="gap-3">
          <DialogTitle className="text-2xl leading-tight font-bold">
            ההרשמה המוקדמת שלך הושלמה בהצלחה! 🎉
          </DialogTitle>
          <DialogDescription className="text-base leading-relaxed text-foreground">
            משהו חדש בדרך אליך…
          </DialogDescription>
        </DialogHeader>
        <EarlyAccessMessage />
        <DialogFooter className="-mx-6 mt-2 -mb-6 px-6">
          <DialogClose asChild>
            <Button variant="gradient" className="h-11 w-full sm:w-auto sm:min-w-32">
              סיום
            </Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// The body of the message, also on the waiting page (app/early-access).
export function EarlyAccessMessage() {
  return (
    <div className="space-y-3 text-base leading-relaxed text-muted-foreground">
      <p>
        אנחנו עובדים על חוויית למידה שתאפשר לך להכיר סטודנטים חדשים, למצוא שותפים ללמידה ולהפוך את
        שעות הלימוד למשהו קצת אחר.
      </p>
      <p>
        ברגע ש-<span lang="en">StuGether</span> תעלה לאוויר, נשלח אליך הודעה עם קישור ישיר לכניסה
        לפלטפורמה, כדי שתוכלו להיות בין הראשונים לגלות, להתחבר ולהתחיל ללמוד ביחד.
      </p>
      <p className="font-semibold text-foreground">
        <span lang="en">StuGether – Learn Better, Together.</span> ❤️
      </p>
    </div>
  );
}
