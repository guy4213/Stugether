import Image from "next/image";
import Link from "next/link";
import { cn } from "cn";
import { SiteNav } from "@/components/landing/site-nav";
import { CTA_BASE, Marked } from "@/components/landing/landing-ui";

// Hero: the laptop mockup fills the section. From xl the section keeps the
// design's 1920×1089 ratio and the photo is zoomed and offset exactly as in
// Figma, so the copy sits on the empty sky at the start (right) side. Below xl
// the copy stacks above a crop of the photo that keeps the laptop.
export function HeroSection({ isAuthed }: { isAuthed: boolean }) {
  return (
    <section className="relative overflow-hidden bg-[linear-gradient(180deg,#e4eefa_0%,#d3e4f5_100%)] xl:bg-none">
      <div className="relative mx-auto max-w-[1920px] xl:aspect-[1920/1089]">
        <div className="xl:absolute xl:inset-x-0 xl:top-0">
          <SiteNav isAuthed={isAuthed} />
        </div>

        <div className="relative z-10 px-4 pt-10 pb-10 md:px-10 xl:absolute xl:start-[4%] xl:top-[36.45%] xl:p-0 2xl:start-[13.23%]">
          <HeroCopy isAuthed={isAuthed} />
        </div>

        {/* The photo's bitmap offsets are physical (left/top), not layout. */}
        <div className="relative aspect-[4/3] overflow-hidden sm:aspect-[16/10] xl:absolute xl:inset-0 xl:aspect-auto">
          <div className="absolute inset-0 xl:inset-auto xl:top-[-14.81%] xl:left-[-3.39%] xl:h-[126.34%] xl:w-[127.34%]">
            <Image
              src="/landing/hero-mockup.png"
              alt="חדר לימוד של StuGether פתוח על לפטופ, עם הסמנים של חברי הקבוצה שעובדים יחד"
              fill
              preload
              sizes="(min-width: 1280px) 128vw, 100vw"
              className="object-cover object-[22%_62%] xl:object-center"
            />
          </div>
        </div>
      </div>
    </section>
  );
}

function HeroCopy({ isAuthed }: { isAuthed: boolean }) {
  return (
    <div className="flex flex-col items-start">
      <h1 className="font-lp-display text-[40px] leading-[1.2] font-bold text-lp-ink sm:text-5xl">
        מהיום סטודנטים
        <br />
        לומדים <Marked underline="hero">ביחד</Marked>
      </h1>

      <p className="mt-8 max-w-[356px] ps-[5px] text-[20px] leading-[1.123] text-lp-ink sm:text-[22px]">
        ב-StuGether מתחברים לסטודנטים שלומדים את אותם הקורסים, כדי לשתף ידע, לפתור תרגילים ולהבין את
        החומר ביחד.
      </p>

      <div className="mt-10 flex w-full gap-4 sm:w-auto xl:mt-[62px]">
        <a
          href="#how"
          className={cn(
            CTA_BASE,
            "h-14 flex-1 bg-white font-lp-button text-xl text-primary sm:h-[63px] sm:w-[228px] sm:flex-none sm:text-2xl xl:max-2xl:w-[200px]",
          )}
        >
          איך זה עובד
        </a>
        {isAuthed ? (
          <Link
            href="/dashboard"
            className={cn(
              CTA_BASE,
              "h-14 flex-1 bg-primary font-lp-button text-xl text-white sm:h-[63px] sm:w-[228px] sm:flex-none sm:text-2xl xl:max-2xl:w-[200px]",
            )}
          >
            המשך ללמוד
          </Link>
        ) : (
          <a
            href="#join"
            className={cn(
              CTA_BASE,
              "h-14 flex-1 bg-primary font-lp-button text-xl text-white sm:h-[63px] sm:w-[228px] sm:flex-none sm:text-2xl xl:max-2xl:w-[200px]",
            )}
          >
            להרשמה חינם
          </a>
        )}
      </div>
    </div>
  );
}
