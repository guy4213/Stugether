"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { AuthShell } from "@/components/auth/auth-shell";
import { isEarlyAccess } from "@/lib/auth/early-access";
import { trackEarlyAccess } from "@/lib/early-access/track-client";

// /signup while signups are closed (lib/auth/signup-gate.ts). Nothing is
// collected here; a visit from the early-access landing page is still
// counted (anonymously) for the stats dashboard.
export function SignupClosed() {
  const tracked = useRef(false);
  useEffect(() => {
    if (tracked.current || !isEarlyAccess(new URLSearchParams(window.location.search))) return;
    tracked.current = true;
    trackEarlyAccess("signup_view", "closed");
  }, []);

  return (
    <AuthShell title="ההרשמה תיפתח בקרוב" subtitle="אנחנו מסיימים את ההכנות האחרונות">
      <div className="space-y-6">
        <p className="text-base leading-relaxed text-muted-foreground">
          ההרשמה ל-StuGether תיפתח בימים הקרובים. נשמח לראות אותך כאן שוב!
        </p>
        <Button asChild variant="gradient" className="h-12 w-full text-base">
          <Link href="/">לעמוד הבית</Link>
        </Button>
      </div>

      <p className="mt-6 text-center text-sm text-muted-foreground">
        כבר יש לך חשבון?{" "}
        <Link href="/login" className="font-medium text-primary hover:underline">
          התחברות
        </Link>
      </p>
    </AuthShell>
  );
}
