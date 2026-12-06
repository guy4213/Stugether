"use client";

import { useState, useSyncExternalStore, useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import { PaletteIcon } from "lucide-react";
import { cn } from "cn";
import { setDemoMode } from "@/lib/demo/actions";
import { DEMO_COOKIE, DEMO_OFF } from "@/lib/demo/constants";

const APP_PATHS = ["/dashboard", "/courses", "/rooms", "/notifications", "/analytics", "/profile"];

// Demo is on unless the cookie says "off" (same rule as lib/demo/state.ts).
function readDemoOn(): boolean {
  const match = document.cookie.match(new RegExp(`(?:^|; )${DEMO_COOKIE}=([^;]*)`));
  return match?.[1] !== DEMO_OFF;
}

const noopSubscribe = () => () => {};

// Floating toggle (bottom-right in RTL): demo mode ⇄ regular mode.
export function DemoSwitcher() {
  const router = useRouter();
  const pathname = usePathname();
  const cookieOn = useSyncExternalStore(noopSubscribe, readDemoOn, () => true);
  // The cookie is read on render only; remember what this tab just chose.
  const [chosen, setChosen] = useState<boolean | null>(null);
  const on = chosen ?? cookieOn;
  const [pending, startTransition] = useTransition();

  function toggle() {
    const next = !on;
    startTransition(async () => {
      await setDemoMode(next);
      setChosen(next);
      const inApp = APP_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`));
      if (next && !inApp) router.push("/dashboard");
      else router.refresh();
    });
  }

  // A room and a private chat keep their message box at the bottom: step
  // aside there entirely (QA 14.11.2026 — it covered the composer).
  if (/^\/(rooms|messages)\/[^/]+/.test(pathname)) return null;

  return (
    // Its own labelled landmark, so all page content sits in a landmark (axe "region").
    <aside aria-label="מצב תצוגה">
      <button
        type="button"
        role="switch"
        // One stable name; the switch state says whether it is on.
        aria-label="מצב דמו"
        aria-checked={on}
        onClick={toggle}
        disabled={pending}
        title={on ? "לחצו למעבר למצב רגיל" : "לחצו למעבר למצב דמו"}
        className={cn(
          "fixed start-4 bottom-4 z-50 flex h-11 items-center gap-2 rounded-full text-sm font-bold shadow-[0_10px_24px_-10px_rgba(15,27,51,.55)] transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-70 max-lg:bottom-[calc(76px+env(safe-area-inset-bottom))]",
          on
            ? "bg-violet px-4 text-white hover:brightness-110"
            : // Regular mode: a small round icon, so it doesn't cover content.
              "w-11 justify-center border border-border bg-white/90 text-muted-foreground backdrop-blur hover:bg-surface-2 hover:text-foreground",
        )}
      >
        <PaletteIcon className="size-4" aria-hidden />
        <span className={cn(!on && "sr-only")}>{on ? "מצב דמו" : "מצב רגיל"}</span>
        <span
          aria-hidden
          className={cn(
            !on && "hidden",
            "relative h-5 w-9 rounded-full transition-colors",
            on ? "bg-white/35" : "bg-switch-off",
          )}
        >
          <span
            className={cn(
              "absolute top-0.5 size-4 rounded-full bg-white shadow transition-all",
              on ? "start-[18px]" : "start-0.5",
            )}
          />
        </span>
      </button>
    </aside>
  );
}
