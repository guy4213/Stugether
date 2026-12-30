import type { Metadata } from "next";
import Link from "next/link";
import { SiteFooter } from "@/components/app/site-footer";
import { ACCESSIBILITY_COORDINATOR as C, LAST_REVIEWED } from "@/lib/accessibility/statement";

export const metadata: Metadata = { title: "הצהרת נגישות" };

const REVIEWED = new Intl.DateTimeFormat("he-IL", { dateStyle: "long" }).format(
  new Date(`${LAST_REVIEWED}T12:00:00`),
);

// Accessibility statement (Equal Rights for Persons with Disabilities
// (Service Accessibility Adjustments) Regulations, 2013, reg. 35). Public:
// reachable signed in or not, linked from the footer of every page.
export default function AccessibilityPage() {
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
            <h1 className="text-3xl font-extrabold">הצהרת נגישות</h1>
            <p className="text-muted-foreground">עודכנה לאחרונה: {REVIEWED}</p>
          </header>

          <section aria-labelledby="commitment">
            <h2 id="commitment">המחויבות שלנו</h2>
            <p>
              <span lang="en">StuGether</span> היא פלטפורמה ללמידה משותפת של סטודנטים. חשוב לנו שכל
              סטודנט וסטודנטית, כולל אנשים עם מוגבלות, יוכלו להשתמש בה באופן שוויוני, עצמאי ונוח.
              אנחנו פועלים להנגשת השירות לפי חוק שוויון זכויות לאנשים עם מוגבלות, התשנ&quot;ח-1998,
              ותקנות שוויון זכויות לאנשים עם מוגבלות (התאמות נגישות לשירות), התשע&quot;ג-2013.
            </p>
          </section>

          <section aria-labelledby="level">
            <h2 id="level">רמת הנגישות</h2>
            <p>
              האתר הותאם לדרישות התקן הישראלי ת&quot;י 5568, המבוסס על הנחיות{" "}
              <span lang="en">WCAG</span> ברמה <span lang="en">AA</span>. הבדיקה האחרונה נערכה ב-
              {REVIEWED}, בבדיקה אוטומטית ובבדיקה ידנית של ניווט במקלדת, תצוגה בנייד והגדלה.
            </p>
          </section>

          <section aria-labelledby="done">
            <h2 id="done">מה עשינו כדי להנגיש את האתר</h2>
            <ul>
              <li>אפשר להפעיל את כל האתר במקלדת בלבד, ותמיד רואים איפה נמצא הפוקוס.</li>
              <li>בראש כל עמוד יש קישור &quot;דילוג לתוכן הראשי&quot;.</li>
              <li>לכל עמוד יש כותרת שמתארת אותו, ומבנה כותרות מסודר.</li>
              <li>לכל שדה בטופס יש תווית, והודעות שגיאה מוצגות ליד הטופס ומוקראות.</li>
              <li>לתמונות ולכפתורי אייקון יש טקסט חלופי.</li>
              <li>הצבעים עומדים ביחס הניגודיות הנדרש, ומידע לא מועבר רק באמצעות צבע.</li>
              <li>אפשר להגדיל את התצוגה עד 400% בלי לאבד תוכן ובלי גלילה לרוחב.</li>
              <li>
                הודעות חדשות בצ&apos;אט ובחדר הלימוד מוקראות לקוראי מסך, וחלונות קופצים נסגרים במקש
                <span lang="en"> Esc</span>.
              </li>
              <li>האנימציות מכבדות את הגדרת &quot;הפחתת תנועה&quot; של המכשיר.</li>
              <li>
                בצד המסך יש כפתור &quot;תפריט נגישות&quot;: הגדלת טקסט, ריווח בין אותיות ושורות,
                היפוך צבעים, גווני אפור, הדגשת קישורים, סמן גדול, סרגל קריאה, הקראת טקסט ועצירת
                אנימציות.
              </li>
            </ul>
          </section>

          <section aria-labelledby="support">
            <h2 id="support">דפדפנים וטכנולוגיות מסייעות</h2>
            <p>
              האתר מותאם לגרסאות העדכניות של <span lang="en">Chrome</span>,{" "}
              <span lang="en">Edge</span>, <span lang="en">Firefox</span> ו-
              <span lang="en">Safari</span>, במחשב ובנייד, ולשימוש עם קוראי המסך{" "}
              <span lang="en">NVDA</span> ו-<span lang="en">VoiceOver</span>.
            </p>
          </section>

          <section aria-labelledby="limits">
            <h2 id="limits">חלקים שעדיין אינם נגישים במלואם</h2>
            <ul>
              <li>
                <strong>הלוח המשותף בחדר הלימוד</strong> הוא משטח ציור חופשי, ותוכנו לא מוקרא לקורא
                מסך. חלופה: הצ&apos;אט של החדר והעלאת תרגילים כקובץ.
              </li>
              <li>
                <strong>שיחות הווידאו בחדר</strong> מתקיימות בין המשתתפים בזמן אמת, בלי כתוביות.
                חלופה: הצ&apos;אט של החדר, שפתוח במקביל לשיחה.
              </li>
              <li>
                <strong>תוכן שמשתמשים מעלים</strong>, כמו תמונות וקובצי <span lang="en">PDF</span>{" "}
                של תרגילים, עלול שלא להיות נגיש. אנחנו מעודדים להוסיף לכל תרגיל כותרת שמתארת אותו.
              </li>
              <li>
                <strong>תשובות העוזר החכם</strong> נוצרות אוטומטית, ולכן ייתכן שמבנה הטקסט בהן לא
                יהיה תמיד מושלם.
              </li>
            </ul>
            <p className="mt-3">אם נתקלתם בחלק אחר שאינו נגיש, נשמח לשמוע ולתקן.</p>
          </section>

          <section aria-labelledby="contact">
            <h2 id="contact">פנייה לרכז הנגישות</h2>
            <p>
              נתקלתם בבעיית נגישות, או שיש לכם הצעה לשיפור? פנו לרכז הנגישות. נשתדל להשיב תוך 5 ימי
              עבודה.
            </p>
            <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 rounded-2xl bg-card p-5 shadow-sm">
              <dt className="font-semibold">שם</dt>
              <dd>{C.name}</dd>
              <dt className="font-semibold">טלפון</dt>
              <dd>
                <a href={C.phoneHref} dir="ltr">
                  {C.phone}
                </a>
              </dd>
              <dt className="font-semibold">דוא&quot;ל</dt>
              <dd>
                <a href={`mailto:${C.email}`} dir="ltr">
                  {C.email}
                </a>
              </dd>
            </dl>
            <p className="mt-3">
              כדי שנוכל לטפל בפנייה, ציינו בבקשה באיזה עמוד נתקלתם בבעיה, מה ניסיתם לעשות, ובאיזה
              דפדפן או טכנולוגיה מסייעת השתמשתם.
            </p>
          </section>

          <section aria-labelledby="physical">
            <h2 id="physical">הסדרי נגישות פיזיים</h2>
            <p>
              <span lang="en">StuGether</span> הוא שירות מקוון בלבד, ואין לו משרדים או מקום קבלת
              קהל.
            </p>
          </section>
        </article>
      </main>

      <SiteFooter />
    </div>
  );
}
