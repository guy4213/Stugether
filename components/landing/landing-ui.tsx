import Image from "next/image";

// Shared pieces of the Figma landing page.

// Underline art under a highlighted word ("ביחד", "להצליח", ...). The art keeps
// its exported size and sits centered just under the word's line box.
const UNDERLINES = {
  hero: { src: "/landing/underline-hero.svg", width: 134.341, height: 21.3409 },
  blue: { src: "/landing/underline-blue.svg", width: 163.002, height: 21.6669 },
  cyan: { src: "/landing/underline-cyan.svg", width: 163.002, height: 21.6669 },
} as const;

export function Marked({
  children,
  underline,
}: {
  children: React.ReactNode;
  underline: keyof typeof UNDERLINES;
}) {
  const art = UNDERLINES[underline];
  return (
    <span className="relative inline-block">
      {children}
      <Image
        src={art.src}
        alt=""
        width={art.width}
        height={art.height}
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-[calc(100%-4px)] mx-auto max-w-none"
      />
    </span>
  );
}

// Focus outline for links and buttons on the white sections; blue sections
// switch its color with focus-visible:outline-white.
export const FOCUS = "outline-offset-3 focus-visible:outline-3 focus-visible:outline-lp-ink";

// Rounded-rectangle CTA of the hero, people and how-it-works sections.
export const CTA_BASE = `inline-flex items-center justify-center rounded-2xl font-bold whitespace-nowrap shadow-lp-button transition-[filter] hover:brightness-105 ${FOCUS}`;
