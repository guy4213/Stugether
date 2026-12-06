"use client";

import { useState } from "react";
import Image from "next/image";
import { cn } from "cn";
import { Marked } from "@/components/landing/landing-ui";

// Answers follow SPEC (room size, who can join, what a room has, modes).
const QUESTIONS = [
  {
    q: "כמה אנשים יכולים להיות בחדר?",
    a: "עד 4 סטודנטים בחדר, כולל מי שפתח אותו. אפשר גם לפתוח חדר וללמוד בו לבד עם StudMate.",
  },
  {
    q: "למי זה מתאים?",
    a: "לכל סטודנט/ית שרוצה ללמוד עם אחרים מאותו קורס: לקראת מבחן, על תרגיל, או פשוט כדי לא ללמוד לבד.",
  },
  {
    q: "אפשר ללמוד עם סטודנטים ממוסדות אחרים?",
    a: "כן. חדר שייך לקורס, ואפשר להזמין אליו גם סטודנטים ממוסד אחר. מי שעוד לא רשום/ה לקורס נרשם/ת אליו כשמאשרים את ההזמנה.",
  },
  {
    q: "מה ההבדל בין מצב רגיל למצב ריכוז?",
    a: "במצב רגיל לומדים יחד ומדברים. במצב ריכוז ההתראות והצ׳אט מושתקים, וכולם לומדים בשקט ביחד.",
  },
  {
    q: "מה יש בחדר לימוד?",
    a: "צ׳אט, תרגיל ולוח משותף שכולם כותבים עליו בזמן אמת, שיחה עם מיקרופון, מצלמה ושיתוף מסך, ו-StudMate שעונה כשפונים אליו.",
  },
] as const;

// Chip rows as laid out in the design (right to left).
const ROWS = [[1, 0], [2], [3, 4]] as const;

// "תשאלו את StudMate כל דבר" (Figma "חלופה D · שאלו אותנו כל דבר"): picking a
// question plays it as a chat with the assistant.
export function FaqChat() {
  const [active, setActive] = useState(3);
  const current = QUESTIONS[active];

  return (
    <section id="faq" className="bg-primary px-4 py-20 md:px-10 lg:py-[130px]">
      <div className="mx-auto flex max-w-[1440px] flex-col items-center gap-14 xl:flex-row xl:items-start xl:justify-between xl:gap-[90px]">
        <div className="flex w-full flex-col items-start text-white xl:mt-8 xl:max-w-[770px]">
          <h2 className="font-lp-display text-[40px] leading-[1.08] font-extrabold tracking-[-1.5px] sm:text-[48px]">
            תשאלו את StudMate
            <br />
            <Marked underline="cyan">כל דבר</Marked>
          </h2>
          <p className="mt-12 text-[20px] leading-normal lg:mt-[90px]">
            בחרו שאלה, ו-StudMate יענה
          </p>

          <div className="mt-3 flex flex-col items-start gap-3">
            {ROWS.map((row) => (
              <div key={row.join("-")} className="flex flex-wrap gap-3">
                {row.map((i) => (
                  <button
                    key={i}
                    type="button"
                    aria-pressed={i === active}
                    aria-controls="faq-chat"
                    onClick={() => setActive(i)}
                    className={cn(
                      "rounded-full border-[1.5px] bg-white px-[22px] py-[14px] text-start text-[17px] leading-normal font-bold text-lp-ink outline-offset-3 transition-colors hover:bg-primary-soft focus-visible:outline-3 focus-visible:outline-white",
                      i === active ? "border-transparent" : "border-lp-line",
                    )}
                  >
                    {QUESTIONS[i].q}
                  </button>
                ))}
              </div>
            ))}
          </div>
        </div>

        <div className="flex w-full max-w-[580px] shrink-0 flex-col rounded-[34px] bg-white p-5 drop-shadow-[0px_40px_40px_rgba(16,24,64,0.14)] sm:p-[30px] xl:mt-[3px]">
          <div className="flex items-center gap-3 border-b border-[#edf0f5] pb-5">
            <Image src="/landing/faq-studmate.svg" alt="" width={44} height={44} />
            <div className="flex flex-col items-start gap-0.5 font-lp-button leading-normal">
              <span className="text-[18px] font-extrabold text-lp-ink">StudMate</span>
              <span className="text-[13px] font-bold text-[#0f766e]">
                <span aria-hidden>●</span> זמין עכשיו
              </span>
            </div>
          </div>

          <div
            id="faq-chat"
            aria-live="polite"
            className="flex min-h-[277px] flex-col items-start gap-3.5 py-[26px]"
          >
            <div className="flex items-end gap-2">
              <span
                aria-hidden
                className="flex size-[34px] shrink-0 items-center justify-center rounded-full border-3 border-white bg-[#fce4ec] font-lp-ui text-[11px] font-black text-[#a3195b]"
              >
                מפ
              </span>
              <p className="rounded-[20px] rounded-ss-[4px] bg-lp-chip px-[18px] py-[14px] text-[17px] leading-normal font-semibold text-lp-ink">
                <span className="sr-only">שאלה: </span>
                {current.q}
              </p>
            </div>
            <p className="max-w-[416px] rounded-[20px] rounded-se-[4px] bg-primary px-[18px] py-[15px] text-[17px] leading-[1.6] text-white">
              <span className="sr-only">StudMate עונה: </span>
              {current.a}
            </p>
          </div>

          {/* Looks like the room's ask box; questions come from the chips. */}
          <div
            aria-hidden
            className="flex items-center justify-between gap-3 rounded-full bg-lp-chip py-[7px] ps-[22px] pe-[7px]"
          >
            <span className="truncate text-[16px] text-lp-hint">
              בחרו שאלה מתוך השאלות המוצעות...
            </span>
            <span className="flex size-[42px] shrink-0 items-center justify-center rounded-full bg-lp-ink">
              <Image src="/landing/faq-send.svg" alt="" width={14} height={14} />
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
