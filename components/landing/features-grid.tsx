import Image from "next/image";
import Link from "next/link";
import { CheckIcon } from "lucide-react";

const SMALL_FEATURES = [
  {
    icon: "/landing/shape-asterisk.png",
    w: 115,
    h: 115,
    title: "כל הקורסים במקום אחד",
    text: "הקטלוג של המוסד שלכם, עם חיפוש לפי שם או קוד קורס.",
  },
  {
    icon: "/landing/shape-pie.png",
    w: 79,
    h: 53,
    title: "מעקב התקדמות",
    text: "רואים בכל קורס איפה אתם עומדים ומה נשאר לסגור.",
  },
  {
    icon: "/landing/shape-star.png",
    w: 48,
    h: 48,
    title: "הכול בזמן אמת",
    text: "הודעות, משתתפים וסטטוס החדר מתעדכנים מיד אצל כולם.",
  },
  {
    icon: "/landing/icon-mail.png",
    w: 88,
    h: 88,
    title: "הזמנות לחברים",
    text: "מזמינים חברים מהקורס לחדר — באפליקציה וגם במייל.",
  },
];

function Bullets({ items }: { items: string[] }) {
  return (
    <ul className="flex flex-col gap-3">
      {items.map((item) => (
        <li key={item} className="flex items-start gap-3 text-base leading-[1.55]">
          <span
            aria-hidden
            className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-[#e6f6ef] text-[#1f8f68]"
          >
            <CheckIcon className="size-3.5" strokeWidth={3} />
          </span>
          {item}
        </li>
      ))}
    </ul>
  );
}

function Eyebrow({ children }: { children: React.ReactNode }) {
  return (
    <span className="bg-[linear-gradient(270deg,#2563eb,#1f8f68)] bg-clip-text text-sm font-bold tracking-[.4px] text-transparent">
      {children}
    </span>
  );
}

export function FeaturesGrid() {
  return (
    <section
      id="features"
      aria-labelledby="features-title"
      className="mx-auto flex w-full max-w-[1440px] scroll-mt-6 flex-col gap-20 px-4 pt-20 md:px-10 xl:gap-28 xl:px-[120px] xl:pt-28"
    >
      <h2 id="features-title" className="sr-only">
        מה יש כאן
      </h2>

      {/* Room + AI: copy at the start, tablet at the end. */}
      <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-14">
        <div className="flex flex-col gap-5">
          <span
            aria-hidden
            className="flex size-14 items-center justify-center rounded-2xl bg-white shadow-[0_14px_30px_-16px_rgba(37,99,235,.6)]"
          >
            <Image src="/landing/icon-sparkle.png" alt="" width={44} height={44} />
          </span>
          <Eyebrow>חדר לימוד משותף</Eyebrow>
          <h3 className="text-[32px] leading-[1.1] font-extrabold tracking-[-1px] md:text-[42px]">
            לומדים יחד, עם עוזר AI שיושב בחדר
          </h3>
          <p className="text-lg leading-[1.6] text-muted-foreground">
            צ׳אט קבוצתי, תרגיל משותף ומצב AI — בחדר אחד של 2-4 סטודנטים מאותו קורס.
          </p>
          <Bullets
            items={[
              "העוזר עונה רק כשפונים אליו — ב-@AI או ב״שאל את העוזר״",
              "מנחה ומסביר בעברית — לא פותר את המטלה במקומכם",
              "פעולות מהירות: סיכום, רמז, שאלה ותרגול",
            ]}
          />
        </div>
        <Image
          src="/landing/room-tablet.png"
          alt="מסך חדר לימוד בטאבלט: משתתפי החדר, תרגיל משותף ומצב AI"
          width={1141}
          height={819}
          sizes="(min-width: 1440px) 700px, (min-width: 1024px) 58vw, 100vw"
          className="h-auto w-full"
        />
      </div>

      {/* Matching: card at the start, copy at the end. */}
      <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,6fr)_minmax(0,6fr)] lg:gap-16">
        <Link
          href="/students"
          aria-label="מציאת שותפים ללמידה — בואו לראות מקרוב"
          className="group mx-auto block w-full max-w-[460px] rounded-[40px] outline-none focus-visible:ring-4 focus-visible:ring-[#2563eb]/50 lg:order-last"
        >
          <Image
            src="/landing/match-laptop.png"
            alt="כרטיסי סטודנטים עם אחוזי התאמה וכפתור ״הזמנה ללמידה״"
            width={620}
            height={760}
            sizes="(min-width: 1024px) 460px, 90vw"
            className="h-auto w-full transition-transform duration-300 motion-safe:group-hover:-translate-y-1.5"
          />
        </Link>
        <div className="flex flex-col gap-5 lg:order-first">
          <Image
            src="/landing/avatars-row.png"
            alt=""
            width={362}
            height={106}
            className="h-12 w-auto self-start"
          />
          <Eyebrow>מציאת שותפים</Eyebrow>
          <h3 className="text-[32px] leading-[1.1] font-extrabold tracking-[-1px] md:text-[42px]">
            שותפים שבאמת מתאימים לכם
          </h3>
          <p className="text-lg leading-[1.6] text-muted-foreground">
            רואים מי עוד לומד את הקורס, כמה אתם מתאימים, ושולחים הזמנה ללמידה בלחיצה.
          </p>
          <Bullets
            items={[
              "אחוזי התאמה לפי קורסים משותפים, מחלקה, שנה ותחביבים",
              "סינון לפי מוסד, מחלקה, שנה וקורס משותף",
              "חברים והודעות פרטיות — ממשיכים גם מחוץ לחדר",
            ]}
          />
        </div>
      </div>

      <ul className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {SMALL_FEATURES.map((f) => (
          <li
            key={f.title}
            className="flex flex-col gap-3.5 rounded-3xl border border-border bg-card px-6 py-7 shadow-[0_20px_40px_-28px_rgba(15,27,51,.45)]"
          >
            <span aria-hidden className="flex h-14 items-center">
              <Image src={f.icon} alt="" width={f.w} height={f.h} className="h-12 w-auto" />
            </span>
            <h3 className="text-xl font-bold">{f.title}</h3>
            <p className="text-[15px] leading-[1.55] text-muted-foreground">{f.text}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
