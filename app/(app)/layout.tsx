import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { EARLY_ACCESS_WAIT_PATH, isEarlyAccessLocked } from "@/lib/auth/early-access-gate";
import { getShellData } from "@/lib/app/queries";
import { AppNav } from "@/components/app/app-nav";
import { PresenceHeartbeat } from "@/components/app/presence-heartbeat";
import { LiveNotifications } from "@/components/app/live-notifications";
import { BottomTabBar } from "@/components/app/bottom-tab-bar";
import { AppFooter } from "@/components/app/app-footer";

// Auth guard + shared shell for the whole (app) group. A student who has not
// finished the signup wizard is sent there first (SPEC §4.1).
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const { needsOnboarding, deletionPending, ...shell } = await getShellData(user.id);
  if (deletionPending) redirect("/account-deletion");
  if (needsOnboarding) redirect("/onboarding");
  // Early-access accounts wait for the launch (CR 30.12.2026).
  if (user.earlyAccess && isEarlyAccessLocked()) redirect(EARLY_ACCESS_WAIT_PATH);

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <AppNav {...shell} />
      <PresenceHeartbeat />
      <LiveNotifications userId={user.id} />
      <div className="flex min-w-0 flex-1 flex-col">{children}</div>
      <AppFooter />
      <BottomTabBar />
    </div>
  );
}
