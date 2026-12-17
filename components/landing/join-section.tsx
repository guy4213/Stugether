import Image from "next/image";
import Link from "next/link";
import { cn } from "cn";
import { LandingSignupForm } from "@/components/landing/landing-signup-form";
import { FOCUS, Marked } from "@/components/landing/landing-ui";

// Right to left. Each arrow sits in the gap after (left of) its step. The
// middle step has no side padding in the design, so its text fits two lines.
const STEPS = [
  {
    text: "נרשמים תוך דקה",
    tone: "bg-primary px-[22.837px] text-white",
    arrow: "/landing/step-arrow-2.svg",
  },
  {
    text: "מתחברים לסטודנטים מהקורסים שלכם",
    tone: "bg-primary-soft px-0 text-lp-ink",
    arrow: "/landing/step-arrow-1.svg",
  },
  {
    text: "ונהנים מחוויית למידה משותפת",
    tone: "bg-lp-aqua px-[22.837px] text-lp-ink",
    arrow: null,
  },
] as const;

// "הצטרפו לחוויית למידה משותפת" (Figma "קודם · הצטרפו לחוויית למידה משותפת"):
// the three-step strip beside the signup card, and the design credit. While
// signups are closed (lib/auth/signup-gate.ts) the card says they open soon.
export function JoinSection({ isAuthed, signupOpen }: { isAuthed: boolean; signupOpen: boolean }) {
  return (
    <section
      id="join"
      className="relative overflow-hidden bg-white px-4 pt-20 pb-32 md:px-10 lg:pt-[86px] lg:pb-[98px]"
    >
      <Image
        src="/landing/signup-blob.svg"
        alt=""
        width={584}
        height={584}
        aria-hidden
        className="pointer-events-none absolute -end-[67px] top-[447px] max-w-none"
      />

      {/* The design's group is centered 18px right of the page center. */}
      <div className="relative mx-auto flex max-w-[1416px] flex-col items-center gap-16 xl:flex-row xl:justify-between xl:gap-10 xl:pe-9">
        <div className="flex flex-col items-start">
          <h2 className="font-lp-display text-[40px] leading-[1.08] font-extrabold tracking-[-2px] text-lp-ink sm:text-[48px]">
            הצטרפו לחוויית
            <br />
            למידה <Marked underline="blue">משותפת</Marked>
          </h2>
          <StepStrip />
        </div>

        <SignupCard isAuthed={isAuthed} signupOpen={signupOpen} />
      </div>

      <p className="relative mt-16 text-center text-[16px] text-black lg:absolute lg:start-[51px] lg:bottom-[44px] lg:mt-0 lg:text-[18px]">
        קופי, אפיון ועיצוב: שירה ראודי
      </p>
    </section>
  );
}

function StepStrip() {
  return (
    <div className="relative mt-12 w-full sm:mt-[76px] sm:w-[708px] sm:max-md:[zoom:0.85] xl:max-2xl:[zoom:0.85]">
      {/* Shapes over the steps; left offsets as end-*. */}
      <Image
        src="/landing/step-pie.svg"
        alt=""
        width={78.3999}
        height={52.2666}
        aria-hidden
        className="absolute end-[574px] -top-[32.39px] max-w-none max-sm:hidden"
      />
      <span
        aria-hidden
        className="absolute end-[316px] -top-[31.39px] h-[60px] w-[90px] max-sm:hidden"
      >
        <Image
          src="/landing/step-circle-blue.svg"
          alt=""
          width={44}
          height={44}
          className="absolute end-0 top-1"
        />
        <Image
          src="/landing/step-circle-teal.svg"
          alt=""
          width={44}
          height={44}
          className="absolute end-[28px] top-1 mix-blend-multiply"
        />
      </span>
      <Image
        src="/landing/step-star.svg"
        alt=""
        width={48}
        height={48}
        aria-hidden
        className="absolute end-[89px] -top-[31.39px] max-w-none max-sm:hidden"
      />

      <ol className="relative flex flex-col gap-3 sm:flex-row sm:gap-[14.9px]">
        {STEPS.map((step) => (
          <li
            key={step.text}
            className={cn(
              "relative flex shrink-0 items-center justify-center rounded-[27.405px] text-center text-[19.412px] leading-[1.3] max-sm:px-6 max-sm:py-5 sm:h-[94.774px] sm:w-[226.088px]",
              step.tone,
            )}
          >
            {step.text}
            {step.arrow && (
              <Image
                src={step.arrow}
                alt=""
                width={47.9581}
                height={47.9581}
                aria-hidden
                className="absolute -end-[31.45px] top-[calc(50%-21.7px)] z-10 max-w-none max-sm:hidden"
              />
            )}
          </li>
        ))}
      </ol>
    </div>
  );
}

function SignupCard({ isAuthed, signupOpen }: { isAuthed: boolean; signupOpen: boolean }) {
  return (
    <div className="relative w-full max-w-[540px] shrink-0">
      <div className="relative h-[135px] rounded-t-[33px] bg-primary-soft">
        <Image
          src="/landing/signup-dots.svg"
          alt=""
          width={76}
          height={7}
          aria-hidden
          className="absolute start-[37px] top-[39px]"
        />
        <h3 className="absolute start-[37px] top-[59px] text-[24px] leading-normal font-bold text-primary sm:text-[28px]">
          {isAuthed ? "כבר יש לך חשבון" : signupOpen ? "יוצרים חשבון חינם" : "ההרשמה תיפתח בקרוב"}
        </h3>
        <span aria-hidden className="max-sm:hidden">
          <Image
            src="/landing/signup-shape-1.svg"
            alt=""
            width={59}
            height={58}
            className="absolute end-[64px] top-[42px]"
          />
          <Image
            src="/landing/signup-shape-2.svg"
            alt=""
            width={58}
            height={58}
            className="absolute end-[127px] top-[42px]"
          />
          <Image
            src="/landing/signup-shape-3.svg"
            alt=""
            width={58}
            height={29}
            className="absolute end-[127px] top-[105px]"
          />
          <Image
            src="/landing/signup-shape-4.svg"
            alt=""
            width={58}
            height={29}
            className="absolute end-[64px] top-[105px]"
          />
        </span>
      </div>

      <div className="rounded-b-[30px] bg-white drop-shadow-[0px_40px_40px_rgba(16,24,64,0.16)]">
        {isAuthed ? (
          <div className="flex flex-col items-center gap-6 px-10 py-16 text-center">
            <p className="text-[18px] text-lp-ink">אפשר להמשיך ישר ללמוד.</p>
            <Link
              href="/dashboard"
              className={cn(
                "flex h-[60px] w-full items-center justify-center rounded-[14px] bg-primary text-[18px] font-bold text-white",
                FOCUS,
              )}
            >
              המשך ללמוד
            </Link>
          </div>
        ) : signupOpen ? (
          <LandingSignupForm />
        ) : (
          <div className="flex flex-col items-center gap-4 px-10 py-16 text-center">
            <p className="text-[17px] text-lp-slate">
              אנחנו מסיימים את ההכנות האחרונות. נשמח לראות אותך כאן שוב בימים הקרובים!
            </p>
            <p className="mt-2 text-[15px] text-lp-ink">
              כבר יש לך חשבון?{" "}
              <Link href="/login" className={cn("rounded font-bold hover:text-primary", FOCUS)}>
                התחברות
              </Link>
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
