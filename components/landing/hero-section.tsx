import Image from "next/image";
import Link from "next/link";
import { ArrowLeftIcon } from "lucide-react";
import { SiteNav } from "@/components/landing/site-nav";

// Hero: the laptop-on-concrete shot fills the section. On lg+ the section
// takes the photo's exact aspect ratio, so nothing is cropped and the copy
// sits on the empty sky at the start (right) side. Below lg the copy stacks
// above a cropped version of the photo.
export function HeroSection({ isAuthed }: { isAuthed: boolean }) {
  return (
    <section className="relative bg-[linear-gradient(180deg,#e4eefa_0%,#d3e4f5_100%)] text-[#0f1b33]">
      <div className="relative mx-auto max-w-[1920px] lg:aspect-[1920/1089]">
        <div className="lg:absolute lg:inset-x-0 lg:top-0">
          <SiteNav isAuthed={isAuthed} />
        </div>

        <div className="relative z-10 px-4 pt-6 pb-10 md:px-10 lg:absolute lg:inset-y-0 lg:start-0 lg:flex lg:w-[38%] lg:items-center lg:px-0 lg:ps-10 lg:pt-20 lg:pb-0 xl:ps-16 2xl:ps-24">
          <HeroCopy isAuthed={isAuthed} />
        </div>

        <div className="relative aspect-[4/3] overflow-hidden sm:aspect-[16/10] lg:absolute lg:inset-0 lg:aspect-auto">
          <Image
            src="/landing/hero-laptop.jpg"
            alt="חדר לימוד של StuGether פתוח על לפטופ, עם הסמנים של חברי הקבוצה שעובדים יחד"
            fill
            preload
            sizes="(min-width: 1920px) 1920px, 100vw"
            className="object-cover object-[22%_50%] lg:object-center"
          />
        </div>
      </div>
      {/* Soften the photo's hard bottom edge into the page background. */}
      <span
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-linear-to-b from-transparent to-background lg:h-28"
      />
    </section>
  );
}

function HeroCopy({ isAuthed }: { isAuthed: boolean }) {
  return (
    <div className="flex max-w-[560px] flex-col gap-5 xl:gap-7">
      <span className="flex h-9 items-center gap-2 self-start rounded-full border border-white bg-white/70 ps-1.5 pe-4 text-sm font-semibold text-[#1d4ed8] shadow-[0_8px_20px_-12px_rgba(37,99,235,.5)] backdrop-blur">
        <Image src="/landing/icon-sparkle.png" alt="" width={26} height={26} />
        חדרי לימוד עם עוזר AI מובנה
      </span>

      <h1 className="text-[44px] leading-[1.02] font-black tracking-[-1.5px] md:text-6xl lg:text-[52px] xl:text-7xl xl:tracking-[-2.5px] 2xl:text-[84px]">
        סטודנטים
        <br />
        <span className="bg-[linear-gradient(270deg,#2563eb_0%,#3d93d6_45%,#3cc39a_100%)] bg-clip-text text-transparent">
          לומדים ביחד
        </span>
      </h1>

      <p className="max-w-[480px] text-lg leading-[1.6] text-[#3b4a63] xl:text-xl">
        מצאו שותפים מהקורס שלכם, פתחו חדר לימוד משותף ושאלו את עוזר ה-AI בדיוק כשנתקעים — הכול במקום
        אחד.
      </p>

      <div className="flex flex-wrap items-center gap-3">
        <Link
          href={isAuthed ? "/dashboard" : "/signup"}
          className="flex h-14 items-center gap-2.5 rounded-full bg-[#2563eb] px-7 text-lg font-bold text-white shadow-[0_18px_34px_-16px_rgba(37,99,235,.95)] hover:bg-[#1d4ed8]"
        >
          {isAuthed ? "המשך ללמוד" : "הרשמה חינם"}
          <ArrowLeftIcon className="size-5" strokeWidth={2.4} aria-hidden />
        </Link>
        <Link
          href="/#how"
          className="flex h-14 items-center rounded-full border-[1.5px] border-[#2563eb]/30 bg-white/70 px-6 text-base font-semibold text-[#1d4ed8] backdrop-blur hover:bg-white"
        >
          איך זה עובד?
        </Link>
      </div>

      <div className="flex items-center gap-3">
        <Image
          src="/landing/avatars-row.png"
          alt=""
          width={362}
          height={106}
          className="h-11 w-auto xl:h-12"
        />
        <p className="text-sm leading-snug text-[#3b4a63]">
          <strong className="block text-base font-extrabold text-[#0f1b33]">+10K סטודנטים</strong>
          כבר לומדים ביחד
        </p>
      </div>
    </div>
  );
}
