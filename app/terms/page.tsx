import type { Metadata } from "next";
import Link from "next/link";
import { SiteFooter } from "@/components/app/site-footer";
import { PRIVACY_CONTACT as C, PRIVACY_PATH } from "@/lib/legal/privacy";
import { TERMS_LAST_UPDATED } from "@/lib/legal/terms";

export const metadata: Metadata = { title: "תנאי שימוש" };

const UPDATED = new Intl.DateTimeFormat("he-IL", { dateStyle: "long" }).format(
  new Date(`${TERMS_LAST_UPDATED}T12:00:00`),
);

// Terms of use. A working draft until the client's lawyer sends the final
// wording (lib/legal/terms.ts: bump TERMS_VERSION when it changes).
export default function TermsPage() {
  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <header className="border-b border-border bg-card px-4 py-4">
        <div className="mx-auto max-w-3xl">
          <Link
            href="/"
            className="rounded-sm text-2xl font-bold text-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          >
            <span lang="en">StuGether</span>
            <span className="sr-only"> — דף הבית</span>
          </Link>
        </div>
      </header>

      <main id="main-content" className="flex-1 px-4 py-10">
        <article className="mx-auto max-w-3xl space-y-8 leading-relaxed text-foreground [&_a]:font-medium [&_a]:text-primary [&_a]:underline [&_a]:underline-offset-4 [&_h2]:mb-3 [&_h2]:text-xl [&_h2]:font-bold [&_li]:ms-5 [&_ul]:list-disc [&_ul]:space-y-1.5">
          <header className="space-y-2">
            <h1 className="text-3xl font-extrabold">תנאי שימוש</h1>
            <p className="text-muted-foreground">עודכנו לאחרונה: {UPDATED}</p>
          </header>

          <section aria-labelledby="service">
            <h2 id="service">השירות</h2>
            <p>
              <span lang="en">StuGether</span> (&quot;השירות&quot;), המופעלת על ידי {C.operator},
              מאפשרת לסטודנטים למצוא שותפים ללמידה מאותו קורס, ללמוד יחד בחדרי לימוד ולהיעזר בעוזר
              חכם. השימוש בשירות מהווה הסכמה לתנאים האלה ול
              <Link href={PRIVACY_PATH}>מדיניות הפרטיות</Link>.
            </p>
          </section>

          <section aria-labelledby="account">
            <h2 id="account">החשבון</h2>
            <ul>
              <li>השירות מיועד לסטודנטים בני 18 ומעלה.</li>
              <li>יש למסור פרטים נכונים, ולא להתחזות לאדם אחר.</li>
              <li>אתם אחראים לשמירה על הסיסמה ולפעולות שנעשות בחשבון שלכם.</li>
            </ul>
          </section>

          <section aria-labelledby="conduct">
            <h2 id="conduct">כללי התנהגות</h2>
            <p>אסור להשתמש בשירות כדי:</p>
            <ul>
              <li>להטריד, לאיים, לפגוע או להפלות אדם אחר.</li>
              <li>לפרסם תוכן לא חוקי, פוגעני, מטעה או שמפר זכויות יוצרים.</li>
              <li>לפגוע בפרטיות של אחרים, לרבות צילום, הקלטה או הפצה בלי רשות.</li>
              <li>לשלוח ספאם או פרסומות, או לנסות להונות.</li>
              <li>לשבש את פעולת השירות או לגשת למידע שלא הורשיתם לראות.</li>
              <li>להגיש עבודה מוערכת שנכתבה בניגוד לכללי המוסד שלכם.</li>
            </ul>
            <p className="mt-3">
              אפשר לדווח על הפרה מתוך השירות. אנחנו רשאים להסיר תוכן, להשבית חשבון או לסגור חדר.
            </p>
          </section>

          <section aria-labelledby="content">
            <h2 id="content">תוכן שאתם מעלים</h2>
            <p>
              התוכן נשאר שלכם. אתם מאשרים לנו לאחסן ולהציג אותו למשתתפים לצורך הפעלת השירות, ואחראים
              לכך שמותר לכם לשתף אותו.
            </p>
          </section>

          <section aria-labelledby="ai">
            <h2 id="ai">העוזר החכם</h2>
            <p>
              תשובות העוזר נוצרות באופן אוטומטי, עלולות להיות שגויות ואינן תחליף לחומר הקורס או
              למרצה. בדקו אותן לפני שאתם מסתמכים עליהן.
            </p>
          </section>

          <section aria-labelledby="liability">
            <h2 id="liability">אחריות</h2>
            <p>
              השירות ניתן כמות שהוא (<span lang="en">as is</span>). איננו אחראים לתוכן שמשתמשים
              מפרסמים, להתנהגותם או להצלחה בלימודים, ולא מתחייבים שהשירות יפעל ללא תקלות או הפסקות.
              אין באמור כדי לגרוע מזכויות שלא ניתן לוותר עליהן לפי דין.
            </p>
          </section>

          <section aria-labelledby="end">
            <h2 id="end">סיום השימוש</h2>
            <p>
              אפשר למחוק את החשבון בכל עת מעמוד הפרופיל, כמפורט במדיניות הפרטיות. אנחנו רשאים להפסיק
              את השירות או חשבון שמפר את התנאים.
            </p>
          </section>

          <section aria-labelledby="changes">
            <h2 id="changes">שינויים ודין חל</h2>
            <p>
              אם נשנה את התנאים נעדכן את התאריך בראש העמוד, ועל שינוי מהותי נודיע בשירות או במייל.
              על התנאים חלים דיני מדינת ישראל, וסמכות השיפוט נתונה לבתי המשפט המוסמכים בה.
            </p>
            <p className="mt-3">
              לפניות:{" "}
              <a href={`mailto:${C.email}`} dir="ltr">
                {C.email}
              </a>
            </p>
          </section>
        </article>
      </main>

      <SiteFooter />
    </div>
  );
}
