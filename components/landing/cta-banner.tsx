import Image from "next/image";
import Link from "next/link";
import { ArrowLeftIcon } from "lucide-react";

export function CtaBanner({ isAuthed }: { isAuthed: boolean }) {
  return (
    <section className="mx-auto w-full max-w-[1440px] px-4 pt-24 md:px-10 xl:px-[120px] xl:pt-32">
      <div className="relative flex flex-col items-start gap-8 overflow-hidden rounded-[28px] bg-[linear-gradient(260deg,#2563eb_0%,#3d93d6_50%,#3cc39a_100%)] px-7 py-12 text-white shadow-[0_30px_60px_-30px_rgba(37,99,235,.7)] lg:flex-row lg:items-center lg:justify-between lg:rounded-[36px] lg:px-[72px] lg:py-16">
        <span
          aria-hidden
          className="absolute end-24 -top-[140px] size-[340px] rounded-full bg-white/10"
        />
        <Image
          src="/landing/shape-rings.png"
          alt=""
          width={90}
          height={60}
          className="absolute end-[34%] bottom-6 hidden opacity-90 lg:block"
        />
        <Image
          src="/landing/icon-mail.png"
          alt=""
          width={88}
          height={88}
          className="absolute end-[42%] top-8 hidden size-14 -rotate-12 rounded-full shadow-[0_16px_30px_-12px_rgba(2,12,40,.5)] [animation-duration:3s] motion-safe:animate-bounce xl:block"
        />

        <div className="relative flex flex-col gap-4">
          <h2 className="text-[34px] leading-[1.05] font-extrabold tracking-[-1px] lg:text-[50px]">
            {isAuthed ? (
              "ממשיכים ללמוד ביחד?"
            ) : (
              <>
                מוכנים להתחיל
                <br />
                ללמוד ביחד?
              </>
            )}
          </h2>
          <p className="text-lg text-white/90">
            {isAuthed ? "החדרים והקורסים שלך מחכים בדשבורד." : "ההרשמה לוקחת פחות מדקה."}
          </p>
          <Image
            src="/landing/avatars-row.png"
            alt=""
            width={362}
            height={106}
            className="h-11 w-auto self-start"
          />
        </div>
        <div className="relative flex w-full flex-col gap-3 sm:w-[300px]">
          <Link
            href={isAuthed ? "/dashboard" : "/signup"}
            className="flex h-[60px] items-center justify-center gap-2.5 rounded-full bg-white text-lg font-extrabold text-[#1d4ed8] shadow-[0_16px_30px_-14px_rgba(2,12,40,.6)] hover:bg-[#eef4ff]"
          >
            {isAuthed ? "המשך ללמוד" : "הרשמה חינם"}
            <ArrowLeftIcon className="size-5" strokeWidth={2.4} aria-hidden />
          </Link>
          {!isAuthed && (
            <Link
              href="/login"
              className="flex h-[52px] items-center justify-center rounded-full border-[1.5px] border-white/60 text-base font-semibold text-white hover:bg-white/10"
            >
              כבר יש לי חשבון
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}
