"use client";

import Image from "next/image";
import { Accordion } from "radix-ui";
import { cn } from "cn";
import { FOCUS, Marked } from "@/components/landing/landing-ui";

const FEATURES = [
  {
    id: "01",
    title: "התאמה חכמה של שותפים",
    body: (
      <>
        המערכת מציעה שותפים לפי קורסים משותפים, נושא, שעות למידה וסגנון,
        <br className="max-lg:hidden" /> עם אחוז התאמה ברור לכל סטודנט.
      </>
    ),
  },
  {
    id: "02",
    title: "מעקב התקדמות בכל קורס",
    body: "רואים אילו נושאים מהסילבוס כבר עברתם, כמה נשאר, ומתי המבחן הקרוב.",
  },
  {
    id: "03",
    title: "מרחב למידה משותף וחכם",
    body: "צ׳אט, תרגיל ולוח משותף, שיחת וידאו ו-StudMate, העוזר של החדר. הכל במקום אחד.",
  },
  {
    id: "04",
    title: "התאמה לשעות הלמידה שלכם",
    body: "מסמנים מתי נוח לכם ללמוד, ומקבלים שותפים וחדרים שמתאימים ללוח הזמנים שלכם.",
  },
] as const;

// "כל מה שצריך כדי להצליח בקורס" (Figma "קודם · כל מה שצריך כדי להצליח בקורס"):
// a one-open-at-a-time accordion beside the laptop demo card.
export function FeaturesSection() {
  return (
    <section className="overflow-hidden bg-white px-4 py-20 md:px-10 lg:py-[130px]">
      <div className="mx-auto flex max-w-[1440px] flex-col items-center gap-14 xl:flex-row xl:gap-20">
        <DemoCard />

        <div className="flex w-full max-w-[740px] flex-1 flex-col items-start xl:max-w-none">
          <h2 className="mb-12 font-lp-display text-[40px] leading-[1.19] font-extrabold tracking-[-1.5px] text-lp-ink lg:mb-[117px] lg:w-[477px] lg:text-[48px]">
            כל מה שצריך כדי
            <br />
            <Marked underline="blue">להצליח</Marked> בקורס
          </h2>

          <Accordion.Root
            type="single"
            collapsible
            defaultValue="01"
            className="w-full border-t border-lp-line"
          >
            {FEATURES.map((feature) => (
              <Accordion.Item
                key={feature.id}
                value={feature.id}
                className="group border-b border-lp-line"
              >
                {/* Radix renders the header as an h3. */}
                <Accordion.Header>
                  <Accordion.Trigger
                    className={cn("flex w-full items-center rounded-lg py-6 text-start", FOCUS)}
                  >
                    <span className="w-[77px] shrink-0 font-lp-display text-[36px] leading-none font-extrabold text-primary max-sm:w-16 max-sm:text-[30px]">
                      {feature.id}
                    </span>
                    <span className="flex-1 text-[20px] font-bold text-lp-ink sm:text-[23px]">
                      {feature.title}
                    </span>
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-lp-chip transition-colors group-data-[state=open]:bg-primary">
                      <Image
                        src="/landing/icon-plus.svg"
                        alt=""
                        width={14}
                        height={14}
                        className="group-data-[state=open]:hidden"
                      />
                      <Image
                        src="/landing/icon-minus.svg"
                        alt=""
                        width={14}
                        height={14}
                        className="hidden group-data-[state=open]:block"
                      />
                    </span>
                  </Accordion.Trigger>
                </Accordion.Header>
                <Accordion.Content className="overflow-hidden data-[state=closed]:animate-accordion-up data-[state=open]:animate-accordion-down">
                  <p className="ps-[75px] pe-[34px] pb-[26px] text-[18px] leading-[1.22] text-lp-muted max-sm:ps-16 max-sm:pe-0 sm:text-[20px]">
                    {feature.body}
                  </p>
                </Accordion.Content>
              </Accordion.Item>
            ))}
          </Accordion.Root>
        </div>
      </div>
    </section>
  );
}

// The laptop photo card with the "come see" pill (scrolls to the room section)
// and the blue asterisk over its top corner.
function DemoCard() {
  return (
    <div className="relative w-full max-w-[620px] shrink-0">
      <div className="relative aspect-[620/760] overflow-hidden rounded-[34px]">
        <Image
          src="/landing/features-demo.jpg"
          alt="כרטיסי שותפים מוצעים לקורס, פתוחים על לפטופ"
          fill
          sizes="(min-width: 1024px) 620px, 100vw"
          className="object-cover"
        />
        <a
          href="#room"
          className={cn(
            "group/cta absolute end-[30px] bottom-[30px] flex items-center font-lp-ui text-white",
            "outline-offset-3 focus-visible:outline-3 focus-visible:outline-white",
          )}
        >
          <span className="rounded-full bg-primary px-7 py-4 text-[18px] leading-[normal] font-bold group-hover/cta:brightness-105">
            בואו לראות מקרוב
          </span>
          <span
            aria-hidden
            dir="ltr"
            className="flex size-[58px] items-center justify-center rounded-full bg-primary text-[24px] leading-[normal] font-medium group-hover/cta:brightness-105"
          >
            &gt;&gt;
          </span>
        </a>
      </div>
      <Image
        src="/landing/shape-asterisk.svg"
        alt=""
        width={115}
        height={115}
        aria-hidden
        className="pointer-events-none absolute -start-[56px] -top-[44px] max-xl:-start-6 max-xl:-top-12"
      />
    </div>
  );
}
