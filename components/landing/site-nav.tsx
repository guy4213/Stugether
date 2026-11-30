"use client";

import Image from "next/image";
import Link from "next/link";
import { MenuIcon } from "lucide-react";
import { cn } from "cn";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { FOCUS } from "@/components/landing/landing-ui";

// In-page sections, in reading order (right to left).
const NAV_LINKS = [
  { href: "#about", label: "מה זה StuGether?" },
  { href: "#how", label: "איך זה עובד" },
  { href: "#room", label: "חדר הלימוד" },
  { href: "#faq", label: "שאלות נפוצות" },
] as const;

const PILL =
  "flex h-11 items-center justify-center rounded-full px-5 text-[15px] font-bold whitespace-nowrap shadow-lp-pill xl:h-12 xl:px-7 xl:text-base 2xl:h-16 2xl:w-[199px] 2xl:text-xl";

// Header over the hero (Figma frame "Frame 13").
export function SiteNav({ isAuthed }: { isAuthed: boolean }) {
  return (
    <header className="relative z-20">
      <nav
        aria-label="ניווט ראשי"
        className="mx-auto flex max-w-[1920px] items-center justify-between gap-4 px-4 pt-4 md:px-10 2xl:items-start 2xl:ps-[39px] 2xl:pe-[69px] 2xl:pt-[33px]"
      >
        <Link href="/" aria-label="StuGether — דף הבית" className={cn("rounded-xl", FOCUS)}>
          <LandingLogo />
        </Link>

        <div className="flex items-center gap-[51px] 2xl:mt-[29px]">
          <ul className="hidden items-center gap-8 text-lg text-lp-ink min-[1800px]:gap-20 xl:flex 2xl:gap-12 2xl:text-xl">
            {NAV_LINKS.map((link) => (
              <li key={link.href}>
                <a
                  href={link.href}
                  className={cn("rounded-md leading-[1.123] hover:text-primary", FOCUS)}
                >
                  {link.label}
                </a>
              </li>
            ))}
          </ul>

          <div className="flex items-center gap-2 sm:gap-4">
            {isAuthed ? (
              <Link href="/dashboard" className={cn(PILL, "bg-primary text-white", FOCUS)}>
                לדשבורד
              </Link>
            ) : (
              <>
                <a href="#join" className={cn(PILL, "bg-white text-primary", FOCUS)}>
                  להרשמה חינם
                </a>
                <Link
                  href="/login"
                  className={cn(PILL, "bg-primary text-white max-sm:hidden", FOCUS)}
                >
                  התחברות
                </Link>
              </>
            )}

            <DropdownMenu>
              <DropdownMenuTrigger
                aria-label="תפריט ניווט"
                className="flex size-11 items-center justify-center rounded-xl text-lp-ink outline-none hover:bg-white/60 focus-visible:ring-3 focus-visible:ring-primary/50 xl:hidden"
              >
                <MenuIcon className="size-6" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                {NAV_LINKS.map((link) => (
                  <DropdownMenuItem key={link.href} asChild>
                    <a href={link.href}>{link.label}</a>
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
        </div>
      </nav>
    </header>
  );
}

// The design's logo: a crop of the full lockup (wordmark only) with the dark
// tagline image under it. The offsets crop the bitmap, so they stay physical.
function LandingLogo() {
  return (
    <span className="flex w-[150px] flex-col items-center sm:w-[190px] 2xl:w-[249px]">
      <span className="relative block aspect-[249/79] w-full overflow-hidden">
        <Image
          src="/landing/logo-mark.png"
          alt=""
          width={727}
          height={441}
          preload
          className="absolute top-[-66.49%] left-[-18.73%] h-[297.54%] w-[155.52%] max-w-none"
        />
      </span>
      <Image
        src="/landing/logo-tagline.png"
        alt=""
        width={727}
        height={441}
        className="aspect-[225/29] w-[90.36%] max-w-none object-fill"
      />
    </span>
  );
}
