import Image from "next/image";
import Link from "next/link";
import { cn } from "cn";
import { CTA_BASE } from "@/components/landing/landing-ui";

// Left to right as in the design; flex-row-reverse puts the first at the left
// and lets each later avatar overlap the one before it.
const AVATARS = ["/landing/people-1.png", "/landing/people-2.png", "/landing/people-3.png"];

// "האנשים שלומדים בקורסים שלכם עכשיו לומדים איתכם" (Figma "Plugin / file cover - 1").
// The avatar row sits inside the second line and scales with the heading (em).
export function PeopleSection({ isAuthed }: { isAuthed: boolean }) {
  return (
    <section className="bg-white px-4 pt-20 pb-20 text-center lg:pt-[238px] lg:pb-[168px]">
      <h2 className="font-lp-display text-[26px] leading-[1.36] font-bold text-lp-ink sm:text-[48px] lg:text-[64px] xl:text-[82.364px]">
        האנשים שלומדים בקורסים שלכם
        <span className="flex flex-wrap items-center justify-center gap-x-[0.32em] whitespace-nowrap">
          <span>עכשיו לומדים</span>
          <AvatarRow />
          <span>איתכם</span>
        </span>
      </h2>

      <p className="mx-auto mt-10 max-w-[636px] text-[20px] leading-[1.123] text-lp-ink lg:mt-14 lg:text-[22px]">
        מצאו סטודנטים שלומדים בדיוק את מה שאתם לומדים, הצטרפו לחדר לימוד משותף והפכו את הלמידה
        לחוויה טובה יותר!
      </p>

      <Link
        href={isAuthed ? "/dashboard" : "#join"}
        className={cn(
          CTA_BASE,
          "mt-[26px] h-[55px] w-[207px] bg-primary font-lp-button text-[22px] text-white",
        )}
      >
        בואו ללמוד ביחד
      </Link>
    </section>
  );
}

function AvatarRow() {
  return (
    <span aria-hidden className="flex shrink-0 flex-row-reverse">
      <span className="relative size-[1.2857em] shrink-0">
        <Image
          src="/landing/people-plus-circle.svg"
          alt=""
          width={105.896}
          height={105.896}
          className="size-full"
        />
        <Image
          src="/landing/people-plus.svg"
          alt=""
          width={47.3526}
          height={47.3526}
          className="absolute inset-0 m-auto size-[0.5749em]"
        />
      </span>
      {AVATARS.map((src) => (
        <Image
          key={src}
          src={src}
          alt=""
          width={212}
          height={212}
          className="relative -me-[0.253em] size-[1.2857em] shrink-0 rounded-full"
        />
      ))}
    </span>
  );
}
