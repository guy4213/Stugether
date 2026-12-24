"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { restoreMyAccount } from "@/lib/account/actions";
import { signOutAndRedirect } from "@/lib/auth/session-actions";

export function RestoreAccount() {
  const [isPending, startTransition] = useTransition();

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        התחרטתם? אפשר לשחזר את החשבון עד למועד המחיקה. החברות בחדרי הלימוד לא חוזרת, וצריך להצטרף
        אליהם מחדש.
      </p>
      <Button
        variant="gradient"
        className="h-12 w-full text-base"
        disabled={isPending}
        onClick={() =>
          startTransition(async () => {
            const result = await restoreMyAccount();
            if (result && !result.ok) toast.error(result.error);
          })
        }
      >
        {isPending ? "משחזרים..." : "שחזור החשבון"}
      </Button>
      <form action={signOutAndRedirect}>
        <Button type="submit" variant="quiet" className="w-full">
          התנתקות
        </Button>
      </form>
    </div>
  );
}
