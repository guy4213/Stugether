import type { Metadata } from "next";
import Image from "next/image";
import { cn } from "cn";
import { landingFontVariables } from "@/components/landing/fonts";
import { HeroSection } from "@/components/landing/hero-section";
import { PeopleSection } from "@/components/landing/people-section";
import { AboutSection } from "@/components/landing/about-section";
import { FeaturesSection } from "@/components/landing/features-section";
import { HowItWorks } from "@/components/landing/how-it-works";
import { RoomSection } from "@/components/landing/room-section";
import { FaqChat } from "@/components/landing/faq-chat";
import { JoinSection } from "@/components/landing/join-section";
import { getCurrentUser } from "@/lib/auth/session";
import { isSignupOpen } from "@/lib/auth/signup-gate";
import { SiteFooter } from "@/components/app/site-footer";

export const metadata: Metadata = {
  title: "StuGether — לומדים ביחד",
};

// Landing page — Figma "דף נחיתה לפיתוח" (11.2026), assets in public/landing.
// Signed-in visitors get "to dashboard" CTAs instead of the signup form.
export default async function HomePage() {
  const isAuthed = (await getCurrentUser()) !== null;

  return (
    <div
      className={cn(landingFontVariables, "flex flex-1 flex-col bg-white font-lp-sans text-lp-ink")}
    >
      <main id="main-content" className="flex flex-col">
        <HeroSection isAuthed={isAuthed} />
        <PeopleSection isAuthed={isAuthed} />
        <AboutSection />
        <FeaturesSection />
        <HowItWorks isAuthed={isAuthed} />
        <RoomSection />
        <FaqChat />
        <JoinSection isAuthed={isAuthed} signupOpen={isSignupOpen()} />
      </main>

      <SiteFooter className="pb-28 lg:pb-4" />

      {/* Floating "ask us" button (bottom-left in the design). */}
      <aside aria-label="שאלות נפוצות">
        <a
          href="#faq"
          aria-label="יש שאלה? StudMate עונה"
          title="יש שאלה? StudMate עונה"
          className="fixed end-4 bottom-4 z-40 rounded-full outline-offset-3 focus-visible:outline-3 focus-visible:outline-lp-ink lg:end-[45px] lg:bottom-9"
        >
          <Image src="/landing/mail-button.svg" alt="" width={88} height={88} />
        </a>
      </aside>
    </div>
  );
}
