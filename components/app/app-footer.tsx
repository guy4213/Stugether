"use client";

import { usePathname } from "next/navigation";
import { SiteFooter } from "@/components/app/site-footer";

// A room or a private chat fills the screen down to its message box, so the
// footer steps aside there (the statement stays one click away in the user menu).
const HIDDEN_ON = [/^\/rooms\/[^/]+/, /^\/messages\/[^/]+/];

export function AppFooter() {
  const pathname = usePathname();
  if (HIDDEN_ON.some((re) => re.test(pathname))) return null;
  return <SiteFooter />;
}
