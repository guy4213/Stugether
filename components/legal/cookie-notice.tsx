"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

// Notice-only cookie banner (decided 30.12.2026 with the client's lawyer):
// it informs and links the privacy policy, and does not gate the Meta Pixel.
// Dismissal is remembered on this device. The landing page has the same
// banner (early-access/cookie-notice.js) with the same storage key.
const STORAGE_KEY = "sg_cookie_notice_v1";

// Local "dismissed" flag as an external store: read on the client only (the
// server snapshot says dismissed, so nothing renders during SSR).
const listeners = new Set<() => void>();
let hiddenThisVisit = false;

function readDismissed(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

function dismiss() {
  try {
    localStorage.setItem(STORAGE_KEY, "1");
  } catch {
    // Private mode: the banner shows again next visit.
  }
  hiddenThisVisit = true;
  listeners.forEach((listener) => listener());
}

export function CookieNotice() {
  const dismissed = useSyncExternalStore(
    subscribe,
    () => hiddenThisVisit || readDismissed(),
    () => true,
  );
  if (dismissed) return null;

  return (
    <section
      role="region"
      aria-label="הודעה על שימוש בעוגיות"
      // Above the phone/tablet bottom tab bar (64px + safe area), like the toasts.
      className="fixed inset-x-3 bottom-[calc(76px+env(safe-area-inset-bottom))] z-50 mx-auto flex max-w-2xl flex-col gap-3 rounded-2xl border border-border bg-white p-4 text-sm text-foreground shadow-[0_8px_30px_rgba(15,27,51,.18)] sm:flex-row sm:items-center lg:bottom-4"
    >
      <p className="flex-1 leading-relaxed">
        אנחנו משתמשים בעוגיות ובטכנולוגיות דומות, כולל <span lang="en">Meta Pixel</span>, כדי שהאתר
        יעבוד, כדי למדוד את השימוש בו ולשיפור הפרסום שלנו. המשך הגלישה מהווה הסכמה לכך.{" "}
        <Link href="/privacy" className="font-medium text-primary underline underline-offset-4">
          למידע נוסף במדיניות הפרטיות
        </Link>
      </p>
      <Button onClick={dismiss} className="shrink-0">
        הבנתי
      </Button>
    </section>
  );
}
