"use client";

import Link from "next/link";
import { MenuIcon } from "lucide-react";
import { LogoWordmark } from "@/components/brand/logo";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

// Only real destinations — no dead links in a demo.
const NAV_LINKS = [
  { href: "/", label: "בית" },
  { href: "/#features", label: "מה יש כאן" },
  { href: "/#how", label: "איך זה עובד" },
  { href: "/courses", label: "קורסים" },
] as const;

const PRIMARY_BUTTON =
  "flex h-11 items-center rounded-full bg-[#2563eb] px-6 text-[15px] font-bold whitespace-nowrap text-white shadow-[0_12px_24px_-12px_rgba(37,99,235,.9)] hover:bg-[#1d4ed8]";

// Public nav that floats over the light landing hero.
export function SiteNav({ isAuthed }: { isAuthed: boolean }) {
  return (
    <header className="relative z-20">
      <nav
        aria-label="ניווט ראשי"
        className="mx-auto flex h-20 max-w-[1440px] items-center justify-between px-4 md:px-10 xl:px-16"
      >
        <div className="flex items-center gap-12">
          <Link href="/" aria-label="StuGether — דף הבית" className="rounded-lg">
            <LogoWordmark />
          </Link>
          <ul className="hidden items-center gap-8 text-[15px] font-medium text-[#3b4a63] lg:flex">
            {NAV_LINKS.map((link, i) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  aria-current={i === 0 ? "page" : undefined}
                  className={i === 0 ? "font-bold text-[#2563eb]" : "hover:text-[#2563eb]"}
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="flex items-center gap-2.5">
          {isAuthed ? (
            <Link href="/dashboard" className={PRIMARY_BUTTON}>
              לדשבורד
            </Link>
          ) : (
            <>
              <Link
                href="/login"
                className="hidden h-11 items-center rounded-full border-[1.5px] border-[#2563eb]/40 bg-white/60 px-5 text-[15px] font-semibold text-[#1d4ed8] backdrop-blur hover:bg-white sm:flex"
              >
                התחברות
              </Link>
              <Link href="/signup" className={PRIMARY_BUTTON}>
                הרשמה חינם
              </Link>
            </>
          )}

          <DropdownMenu>
            <DropdownMenuTrigger
              aria-label="תפריט ניווט"
              className="flex size-11 items-center justify-center rounded-xl text-[#1d4ed8] outline-none hover:bg-white/60 focus-visible:ring-3 focus-visible:ring-[#2563eb]/50 lg:hidden"
            >
              <MenuIcon className="size-5" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-52">
              {NAV_LINKS.map((link) => (
                <DropdownMenuItem key={link.href} asChild>
                  <Link href={link.href}>{link.label}</Link>
                </DropdownMenuItem>
              ))}
              {!isAuthed && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild>
                    <Link href="/login">התחברות</Link>
                  </DropdownMenuItem>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </nav>
    </header>
  );
}
