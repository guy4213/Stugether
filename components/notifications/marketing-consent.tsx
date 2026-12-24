"use client";

import { useOptimistic, useTransition } from "react";
import { toast } from "sonner";
import { Switch } from "@/components/ui/switch";
import { updateMarketingConsent } from "@/lib/account/actions";

// The marketing consent (Communications Law §30A): off unless the student
// turned it on, and can be withdrawn here at any time.
export function MarketingConsent({ consent }: { consent: boolean }) {
  const [optimistic, setOptimistic] = useOptimistic(consent);
  const [, startTransition] = useTransition();

  return (
    <div className="flex items-center justify-between gap-3 rounded-[22px] border border-border bg-white p-6 shadow-card">
      <div className="flex flex-col">
        <span id="marketing-consent" className="text-[15px] font-semibold">
          עדכונים והטבות
        </span>
        <span className="text-[13px] text-muted-foreground">
          דיוור שיווקי מ-StuGether במייל ובטלפון
        </span>
      </div>
      <Switch
        checked={optimistic}
        aria-labelledby="marketing-consent"
        onCheckedChange={(value) =>
          startTransition(async () => {
            setOptimistic(value);
            const result = await updateMarketingConsent(value);
            if (!result.ok) toast.error(result.error);
          })
        }
      />
    </div>
  );
}
