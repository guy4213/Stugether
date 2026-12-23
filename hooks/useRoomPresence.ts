"use client";

import { useEffect } from "react";

const HEARTBEAT_MS = 45_000;

// Reports that the user is inside the room, so others see it as live only while
// someone is really there. Closing the tab or navigating away clears it at once;
// a crash or a lost connection expires on the server after 150 seconds.
export function useRoomPresence(roomId: string, enabled: boolean) {
  useEffect(() => {
    if (!enabled) return;
    const url = `/api/rooms/${roomId}/presence`;
    const report = () => {
      void fetch(url, { method: "POST", keepalive: true }).catch(() => {});
    };
    const leave = () => {
      navigator.sendBeacon(`${url}?leaving=1`);
    };
    const onVisible = () => {
      if (document.visibilityState === "visible") report();
    };

    report();
    const timer = window.setInterval(report, HEARTBEAT_MS);
    window.addEventListener("pagehide", leave);
    window.addEventListener("pageshow", report);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("pagehide", leave);
      window.removeEventListener("pageshow", report);
      document.removeEventListener("visibilitychange", onVisible);
      leave();
    };
  }, [roomId, enabled]);
}
