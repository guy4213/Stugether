"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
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

// The thank-you message after an early-access signup (lib/auth/early-access.ts).
// The text is the client's (06.12.2026). Closing it in any way calls onDone.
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
          <DialogTitle className="text-2xl leading-tight font-bold">תודה רבה!</DialogTitle>
          <DialogDescription className="text-base leading-relaxed text-foreground">
            נרשמת להרשמה המוקדמת וקבלת חודשיים מתנה לשימוש בפלטפורמה :)
          </DialogDescription>
        </DialogHeader>
        <p className="text-base leading-relaxed text-muted-foreground">
          בעלייה לאוויר ב - 3/1/2027 יום ראשון, בשעה 10:00 בבוקר, יישלח אלייך לינק עם קישור לאתר.
        </p>
        <p className="text-base font-semibold">למידה מוצלחת!</p>
        <DialogFooter className="-mx-6 mt-2 -mb-6 px-6">
          <DialogClose asChild>
            <Button variant="gradient" className="h-11 w-full sm:w-auto sm:min-w-32">
              המשך
            </Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// /onboarding?early=1 (a Google sign-up from the landing page): open on
// arrival, and drop the flag from the URL on close so a reload doesn't show
// it again. history.replaceState keeps the wizard as it is (no refetch).
export function EarlyAccessThanksOnArrival() {
  const pathname = usePathname();
  const [open, setOpen] = useState(true);
  return (
    <EarlyAccessThanks
      open={open}
      onDone={() => {
        setOpen(false);
        window.history.replaceState(null, "", pathname);
      }}
    />
  );
}
