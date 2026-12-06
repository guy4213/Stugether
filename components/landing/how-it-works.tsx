import Image from "next/image";
import Link from "next/link";
import { cn } from "cn";
import { CTA_BASE } from "@/components/landing/landing-ui";

// "איך זה עובד?" (Figma "Frame 8"): three step cards, each with a small mockup
// of that step. The mockups are illustrations (aria-hidden); positions inside
// a card follow the design, with physical left offsets written as end-*.
export function HowItWorks({ isAuthed }: { isAuthed: boolean }) {
  return (
    <section
      id="how"
      className="overflow-hidden bg-primary px-4 pt-20 pb-20 text-center lg:pt-[173px] lg:pb-[110px]"
    >
      <h2 className="font-lp-display text-[40px] leading-[1.123] font-bold text-white lg:text-[48px]">
        איך זה עובד?
      </h2>
      <p className="mt-2.5 text-[22px] leading-[1.123] text-white">3 צעדים פשוטים</p>

      <ol className="mt-24 flex flex-col items-center gap-20 lg:mt-[136px] xl:flex-row xl:items-start xl:justify-center xl:gap-[31px]">
        <StepCard n={1} title={["נרשמים", "ובוחרים קורס"]}>
          <CourseSearchMock />
        </StepCard>
        <StepCard n={2} title={["מוצאים שותפים ללמידה", "או פותחים חדר"]}>
          <PartnerMatchMock />
        </StepCard>
        <StepCard n={3} title={["נכנסים לחדר לימוד", "ומתחילים ללמוד יחד"]} tilted>
          <RoomMock />
        </StepCard>
      </ol>

      <Link
        href={isAuthed ? "/dashboard" : "#join"}
        className={cn(
          CTA_BASE,
          "mt-20 h-[55px] w-[224.607px] bg-lp-cyan text-[22px] text-lp-ink lg:mt-[107px]",
          "focus-visible:outline-white",
        )}
      >
        {isAuthed ? "המשך ללמוד" : "אני רוצה להצטרף"}
      </Link>
    </section>
  );
}

// A 361×448 white card with the step number badge over its top edge. Step 3
// leans (-5.39°) and sits a little lower and further out, as in the design.
function StepCard({
  n,
  title,
  tilted = false,
  children,
}: {
  n: number;
  title: [string, string];
  tilted?: boolean;
  children: React.ReactNode;
}) {
  return (
    <li
      className={cn(
        "relative h-[448px] w-[361px] shrink-0 rounded-3xl bg-white max-sm:[zoom:0.9]",
        tilted && "-rotate-[5.39deg] xl:translate-x-[-19.8px] xl:translate-y-4",
      )}
    >
      <div className="absolute inset-x-0 top-[27px] mx-auto size-[308px] rounded-3xl bg-lp-tint" />
      <div
        aria-hidden
        className={cn(
          "absolute inset-x-0 -top-[41px] mx-auto size-[85px]",
          tilted && "translate-x-[-9.6px] translate-y-[3.7px] -rotate-[1.21deg]",
        )}
      >
        <Image
          src={tilted ? "/landing/step-badge-tilted.svg" : "/landing/step-badge.svg"}
          alt=""
          width={85}
          height={85}
        />
        <span className="absolute inset-0 flex items-center justify-center font-lp-button text-[40px] leading-[1.123] font-bold text-white">
          {n}
        </span>
      </div>
      <div aria-hidden>{children}</div>
      <h3 className="absolute inset-x-0 top-[367px] text-[22px] leading-[1.123] font-bold text-lp-ink">
        <span className="sr-only">שלב {n}: </span>
        {title[0]}
        <br />
        {title[1]}
      </h3>
    </li>
  );
}

// Step 1 — course search bar over a course card ("אינפי 1").
function CourseSearchMock() {
  return (
    <div className="absolute inset-x-0 top-[77px] isolate mx-auto flex w-[254px] flex-col items-center font-lp-ui">
      <div className="relative z-[2] -mb-[11.113px] flex h-[36.513px] w-[254px] items-center gap-[6.35px] rounded-[11.113px] bg-white py-[3.175px] ps-[9.525px] pe-[3.175px] drop-shadow-[0px_6.35px_8.731px_rgba(37,99,235,0.14)]">
        <Image src="/landing/how-icon-search.svg" alt="" width={11.9062} height={11.9062} />
        <span className="flex-1 text-start text-[9.525px] text-[#636b7a]">
          חיפוש קורס לפי שם או קוד
        </span>
        <span className="flex h-[30.163px] items-center rounded-[8.731px] bg-linear-to-r from-[#4796d0] to-primary px-[12.7px] text-[9.525px] font-extrabold text-white">
          חיפוש
        </span>
      </div>

      <div className="relative z-[1] flex w-[227.012px] flex-col items-start gap-[7.938px] rounded-[15.875px] bg-white px-[12.7px] pt-[20.637px] pb-[12.7px] drop-shadow-[0px_7.938px_11.906px_rgba(37,99,235,0.14)]">
        <div className="flex w-full items-start justify-between">
          <div className="flex flex-col items-start gap-[1.587px] text-start">
            <span className="text-[13.494px] font-black text-lp-ink">אינפי 1</span>
            <span className="text-[7.938px] text-lp-gray">0366-1101 • שנה א׳</span>
          </div>
          <span className="flex h-[17.462px] w-[20.638px] items-center justify-center rounded-[6.35px] bg-[#f0f0f2] text-[10.319px] font-extrabold text-lp-gray">
            ⋯
          </span>
        </div>

        <div className="flex w-full flex-col gap-[6.35px] rounded-[9.525px] bg-lp-pale px-[9.525px] py-[7.938px]">
          <div className="flex w-full items-center justify-between">
            <div className="flex flex-col items-start text-start">
              <span className="text-[8.731px] font-bold text-lp-ink">התקדמות בקורס</span>
              <span className="text-[7.144px] text-lp-gray">3 מתוך 7 נושאים</span>
            </div>
            <span className="text-[13.494px] font-black text-primary">43%</span>
          </div>
          <div className="flex h-[3.969px] w-full overflow-hidden rounded-[2.381px] bg-[#dce6fb]">
            <div className="h-full w-[76.994px] rounded-[2.381px] bg-primary" />
          </div>
        </div>

        <div className="flex w-full items-center justify-between">
          <span className="flex items-center gap-[3.175px] text-[7.938px] text-lp-gray">
            <Image src="/landing/how-icon-people.svg" alt="" width={10.3188} height={10.3188} />
            <span>8 סטודנטים בקורס</span>
          </span>
          <span className="rounded-full bg-[#fff3dd] px-[6.35px] py-[1.587px] text-[7.144px] font-bold text-[#9a4a10]">
            ● מבחן בעוד 3 ימים
          </span>
        </div>

        <span className="flex h-[28.575px] w-full items-center justify-center rounded-[9.525px] border-[1.191px] border-primary text-[9.525px] font-extrabold text-primary">
          ← כניסה לקורס
        </span>
      </div>
    </div>
  );
}

// Step 2 — a suggested partner card ("יואב לוי", 98% match), a "new room"
// button and the pointer about to click it.
function PartnerMatchMock() {
  return (
    <div className="font-lp-ui">
      <div className="absolute inset-x-0 top-[128.33px] mx-auto flex w-[252px] flex-col items-center rounded-[18.667px] bg-white px-[14.933px] pt-[41.067px] pb-[13.067px] drop-shadow-[0px_9.333px_14px_rgba(37,99,235,0.14)]">
        <span className="text-[14px] font-black text-lp-ink">יואב לוי</span>
        <span className="text-[9.333px] text-lp-gray">מדעי המחשב | שנה א׳</span>
        <span className="w-full pt-[9.333px] pb-[4.667px] text-start text-[8.4px] text-lp-gray">
          קורסים משותפים
        </span>
        <div className="flex w-full flex-wrap items-center justify-start gap-[4.667px]">
          <CourseTag check="/landing/how-icon-check-2.svg">אלגברה לינארית</CourseTag>
          <CourseTag check="/landing/how-icon-check-1.svg">מבוא למדעי המחשב</CourseTag>
          <span className="rounded-full bg-[#f0f0f2] px-[6.533px] py-[1.867px] text-[8.4px] font-bold text-lp-gray">
            +1
          </span>
        </div>
        <div className="flex w-full items-center gap-[5.6px] pt-[11.2px]">
          <span className="flex h-[29.867px] flex-1 items-center justify-center rounded-[9.333px] bg-primary text-[10.267px] font-extrabold text-white">
            הזמנה ללמידה
          </span>
          <span className="flex size-[29.867px] items-center justify-center rounded-[9.333px] bg-lp-pale">
            <Image src="/landing/how-icon-chat.svg" alt="" width={14.9333} height={14.9333} />
          </span>
        </div>
      </div>

      <span className="absolute inset-x-0 top-[98.47px] mx-auto flex size-[59.733px] items-center justify-center rounded-full border-[2.8px] border-primary bg-linear-to-b from-[#dce7fb] to-[#c9d9fa] text-[18.667px] font-black text-primary">
        יל
      </span>
      <span className="absolute inset-x-0 top-[150.73px] mx-auto w-fit rounded-full border-[1.867px] border-white bg-primary px-[7.467px] py-[1.867px] text-[8.4px] font-bold text-white">
        98% התאמה
      </span>
      <span className="absolute end-[48.6px] top-[54.07px] rounded-[11.2px] bg-linear-to-r from-[#4fae9e] to-primary px-[13.067px] py-[8.4px] text-[11.2px] font-extrabold text-white drop-shadow-[0px_7.467px_8.4px_rgba(37,99,235,0.3)]">
        ＋ חדר חדש
      </span>
      <Image
        src="/landing/how-cursor.svg"
        alt=""
        width={17.2308}
        height={22.4}
        className="absolute end-[95.14px] top-[81.14px] max-w-none"
      />
    </div>
  );
}

function CourseTag({ check, children }: { check: string; children: React.ReactNode }) {
  return (
    <span className="flex items-center gap-[2.8px] rounded-full bg-[#dcffe4] px-[7.467px] py-[1.867px] text-[8.4px] font-bold text-[#047a44]">
      <Image src={check} alt="" width={8.4} height={6.53333} />
      {children}
    </span>
  );
}

// Step 3 — a room card ("מטריצות הפיכות") and the room's toolbar. Both lean
// 0.36° more than the card around them (-5.75° in the design).
function RoomMock() {
  return (
    <div className="font-lp-ui">
      <div className="absolute inset-x-0 top-[66.25px] mx-auto flex w-[263.136px] -rotate-[0.36deg] flex-col items-start rounded-[18.795px] border-[1.41px] border-primary bg-white p-[15.036px] drop-shadow-[0px_9.398px_14.097px_rgba(37,99,235,0.14)]">
        <div className="flex w-full items-start justify-between">
          <span className="rounded-full bg-lp-pale px-[7.518px] py-[1.88px] text-[8.458px] font-bold text-primary">
            אלגברה לינארית
          </span>
          <span className="rounded-full bg-[#dcffe4] px-[7.518px] py-[1.88px] text-[8.458px] font-bold text-[#047a44]">
            ● פעיל
          </span>
        </div>
        <div className="flex flex-col items-start pt-[11.277px] text-start">
          <span className="text-[8.458px] text-lp-gray">נושא המפגש</span>
          <span className="text-[15.036px] font-black text-lp-ink">מטריצות הפיכות</span>
        </div>
        <div className="flex flex-col items-start gap-[2.819px] pt-[5.639px] text-[9.398px] text-lp-ink">
          <span>◎ מטרת המפגש: קריאת סיכומים</span>
          <span>◷ 14:30–16:30</span>
        </div>
        <div className="flex w-full items-center justify-between border-t-[0.94px] border-[#eef1f6] pt-[11.277px]">
          <span className="isolate flex items-start">
            <MiniAvatar className="z-[1] -me-[7.518px] bg-[#fff3dd] text-[#9a4a10]">דא</MiniAvatar>
            <MiniAvatar className="z-[2] -me-[7.518px] bg-[#dce7fb] text-[#1d4ed8]">יל</MiniAvatar>
            <MiniAvatar className="z-[3] bg-[#fce4ec] text-[#a3195b]">מפ</MiniAvatar>
          </span>
          <span className="rounded-full bg-primary px-[12.217px] py-[6.578px] text-[10.337px] font-extrabold text-white">
            ← כניסה לחדר
          </span>
        </div>
      </div>

      <div className="absolute inset-x-0 top-[291.9px] mx-auto flex w-fit -translate-y-1/2 -rotate-[0.36deg] items-center gap-[7.518px] rounded-[15.036px] bg-white p-[6.578px] drop-shadow-[0px_9.398px_11.277px_rgba(16,24,64,0.14)]">
        <span className="flex rounded-[9.398px] bg-[#f0f0f2] p-[2.819px] text-[9.398px] font-extrabold">
          <span className="rounded-[7.518px] bg-primary px-[9.398px] py-[3.759px] text-white">
            רגיל
          </span>
          <span className="px-[9.398px] py-[3.759px] text-lp-gray">ריכוז</span>
        </span>
        <ToolButton src="/landing/how-icon-mic.svg" />
        <ToolButton src="/landing/how-icon-camera.svg" />
        <ToolButton src="/landing/how-icon-ai.svg" active />
      </div>
    </div>
  );
}

function MiniAvatar({ className, children }: { className: string; children: React.ReactNode }) {
  return (
    <span
      className={cn(
        "relative flex size-[24.434px] items-center justify-center rounded-full border-[1.88px] border-white text-[7.518px] font-extrabold",
        className,
      )}
    >
      {children}
    </span>
  );
}

function ToolButton({ src, active = false }: { src: string; active?: boolean }) {
  return (
    <span
      className={cn(
        "flex size-[28.193px] items-center justify-center rounded-[9.398px]",
        active ? "bg-primary" : "bg-[#f0f0f2]",
      )}
    >
      <Image src={src} alt="" width={13.1568} height={13.1568} />
    </span>
  );
}
