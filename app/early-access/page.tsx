import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthShell } from "@/components/auth/auth-shell";
import { EarlyAccessMessage } from "@/components/auth/early-access-thanks";
import { Button } from "@/components/ui/button";
import { getCurrentUser } from "@/lib/auth/session";
import { isEarlyAccessLocked } from "@/lib/auth/early-access-gate";
import { finishEarlyAccess } from "@/lib/auth/session-actions";

export const metadata: Metadata = { title: "ההרשמה המוקדמת הושלמה" };

// Where an early-access account lands when it signs in before the launch
// (lib/auth/early-access-gate.ts): the thank-you message and sign-out, nothing
// else. Everyone else goes on to the dashboard.
export default async function EarlyAccessWaitPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (!user.earlyAccess || !isEarlyAccessLocked()) redirect("/dashboard");

  return (
    <AuthShell title="ההרשמה המוקדמת שלך הושלמה בהצלחה! 🎉" subtitle="משהו חדש בדרך אליך…">
      <div className="space-y-6">
        <EarlyAccessMessage />
        <form action={finishEarlyAccess}>
          <Button type="submit" variant="gradient" className="h-12 w-full text-base">
            סיום
          </Button>
        </form>
      </div>
    </AuthShell>
  );
}
