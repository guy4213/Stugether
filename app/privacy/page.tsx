import type { Metadata } from "next";
import Link from "next/link";
import { SiteFooter } from "@/components/app/site-footer";
import { ACCESSIBILITY_PATH } from "@/lib/accessibility/statement";
import { PRIVACY_CONTACT as C, PRIVACY_LAST_UPDATED } from "@/lib/legal/privacy";

export const metadata: Metadata = { title: "מדיניות פרטיות" };

const UPDATED = new Intl.DateTimeFormat("he-IL", { dateStyle: "long" }).format(
  new Date(`${PRIVACY_LAST_UPDATED}T12:00:00`),
);

// Privacy policy (Protection of Privacy Law, 1981, incl. Amendment 13: what
// is collected, why, who receives it, and the user's rights). Public: linked
// from the footer and from the signup consent. Describes what the code does;
// keep it in step when data flows change.
export default function PrivacyPage() {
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
            <h1 className="text-3xl font-extrabold">מדיניות פרטיות</h1>
            <p className="text-muted-foreground">עודכנה לאחרונה: {UPDATED}</p>
          </header>

          <section aria-labelledby="intro">
            <h2 id="intro">כללי</h2>
            <p>
              <span lang="en">StuGether</span> (&quot;השירות&quot;) היא פלטפורמה שבה סטודנטים מוצאים
              שותפים ללמידה מאותו קורס ולומדים יחד בחדרי לימוד, עם עוזר חכם. המדיניות הזאת מסבירה
              איזה מידע אנחנו אוספים, למה, עם מי הוא משותף, ומה הזכויות שלכם. היא נכתבה לפי חוק הגנת
              הפרטיות, התשמ&quot;א-1981, והתקנות שלפיו.
            </p>
            <p className="mt-3">
              אינכם חייבים על פי חוק למסור לנו מידע. עם זאת, בלי פרטי חשבון בסיסיים אי אפשר להשתמש
              בשירות, ובלי פרטי הלימודים (מוסד, מחלקה, קורסים) לא נוכל להציע לכם שותפים מתאימים.
            </p>
          </section>

          <section aria-labelledby="collect">
            <h2 id="collect">איזה מידע אנחנו אוספים</h2>
            <ul>
              <li>
                <strong>פרטי חשבון:</strong> שם מלא, כתובת אימייל, מספר טלפון וסיסמה (שנשמרת מוצפנת
                ואיננו רואים אותה), מועד אישור תנאי השימוש, ואם הסכמתם לקבל דיוור — מועד ההסכמה.
                בהתחברות עם <span lang="en">Google</span> נקבל ממנה את השם והאימייל שלכם.
              </li>
              <li>
                <strong>פרופיל:</strong> תמונת פרופיל, מוסד לימודים, פקולטה, מחלקה, שנה, מסלול,
                סמסטר, עיר, תחביבים, זמני למידה מועדפים ודרכי למידה, וטקסט &quot;אודות&quot; שתבחרו
                לכתוב.
              </li>
              <li>
                <strong>לימודים:</strong> הקורסים שנרשמתם אליהם, ההתקדמות שסימנתם בנושאי הקורס,
                קורסים שסימנתם כמועדפים.
              </li>
              <li>
                <strong>תוכן שאתם יוצרים:</strong> הודעות בחדרי לימוד ובצ&apos;אט פרטי, תרגילים
                וקבצים שאתם מעלים לחדר, שאלות לעוזר החכם ותשובותיו, הזמנות, בקשות חברות ומפגשים שאתם
                קובעים.
              </li>
              <li>
                <strong>פעילות:</strong> מתי הייתם מחוברים לאחרונה, אילו הודעות קראתם (ברמת
                חדר/שיחה), התראות, ונתוני שימוש מצטברים (כמו מספר הודעות ושאלות לעוזר) לצורך
                הסטטיסטיקה האישית שלכם ולניהול השירות.
              </li>
              <li>
                <strong>מידע טכני:</strong> כשמתרחשת תקלה נשמר דיווח טכני (סוג הדפדפן, העמוד, פרטי
                השגיאה) כדי שנוכל לתקן אותה. בדפדפן שלכם נשמרות עוגיות התחברות והעדפות תצוגה (למשל
                צליל התראות). איננו משתמשים בעוגיות פרסום או במעקב של צד שלישי לצורכי שיווק.
              </li>
              <li>
                <strong>ההרשמה המוקדמת:</strong> בדף ההרשמה המוקדמת נאספת סטטיסטיקה אנונימית:
                כניסות, גלילה, לחיצות והאם שליחת הטופס הצליחה, יחד עם סוג המכשיר, האתר שממנו הגעתם
                ומקור הקישור (למשל קוד QR). לשם כך נוצר בכל טעינת דף מזהה אקראי שאינו כולל פרטים
                מזהים ואינו נשמר במכשיר שלכם. אם השארתם בטופס שם מלא, אימייל ומספר טלפון ואישרתם את
                תנאי השימוש ואת מדיניות הפרטיות, הפרטים האלה נשמרים (יחד עם מועד האישור) כדי שנוכל
                לשלוח לכם את הקישור בהשקה, וליצור קשר בעניין ההרשמה המוקדמת והחודשיים במתנה. הם
                גלויים לצוות StuGether בלבד, ואפשר לבקש את מחיקתם בפנייה לכתובת שבסוף העמוד.
              </li>
              <li>
                <strong>דיווחים:</strong> כשאתם מדווחים על משתמש, הודעה, חדר או תקלה נשמרים הסיבה
                והפירוט שכתבתם. בדיווח על הודעה נשמר גם עותק שלה, והוא נשאר בידי צוות האתר גם אם
                ההודעה נמחקת.
              </li>
            </ul>
            <p className="mt-3">
              <strong>שיחות וידאו והלוח המשותף</strong> בחדר הלימוד עוברים ישירות בין המשתתפים ואינם
              מוקלטים או נשמרים אצלנו.
            </p>
          </section>

          <section aria-labelledby="use">
            <h2 id="use">למה אנחנו משתמשים במידע</h2>
            <ul>
              <li>לפתוח ולנהל את החשבון שלכם ולאפשר התחברות.</li>
              <li>
                להציע לכם שותפים ללמידה ולחשב &quot;אחוז התאמה&quot; לפי קריטריונים גלויים (קורסים
                משותפים, מחלקה, שנה, תחביבים ועוד). הפירוט מוצג בפרופיל.
              </li>
              <li>להפעיל את חדרי הלימוד, הצ&apos;אט, ההזמנות וההתראות, כולל התראות במייל.</li>
              <li>להפעיל את העוזר החכם כשמבקשים ממנו (ראו בהמשך).</li>
              <li>לשמור על אבטחת השירות, למנוע שימוש לרעה ולתקן תקלות.</li>
              <li>להפיק נתונים סטטיסטיים מצטברים על השימוש בשירות, שאינם מזהים אתכם.</li>
            </ul>
            <p className="mt-3">איננו מוכרים מידע אישי ואיננו משתמשים בו לפרסום.</p>
          </section>

          <section aria-labelledby="visible">
            <h2 id="visible">מה גלוי למשתמשים אחרים</h2>
            <ul>
              <li>
                <strong>הפרופיל הציבורי</strong> (שם, תמונה, פרטי הלימודים, עיר, תחביבים, זמני ודרכי
                למידה, קורסים משותפים ואם אתם מחוברים עכשיו) גלוי לסטודנטים הרשומים בשירות. טקסט
                ה&quot;אודות&quot; ומספר הטלפון גלויים רק לכם ולצוות האתר.
              </li>
              <li>
                הודעות בחדר לימוד גלויות רק למשתתפי החדר. הודעות בצ&apos;אט פרטי — רק לשני הצדדים.
              </li>
              <li>
                מנהלי השירות רואים נתוני ניהול (משתמשים, חדרים, היקפי שימוש), אבל{" "}
                <strong>אינם רואים את תוכן ההודעות</strong>, חוץ מהודעה שדווחה. פתיחת דיווח ופתיחת
                פרטי משתמש נרשמות ביומן.
              </li>
            </ul>
          </section>

          <section aria-labelledby="ai">
            <h2 id="ai">העוזר החכם</h2>
            <p>
              העוזר פועל רק כשמישהו בחדר פונה אליו (<span lang="en">@AI</span> או &quot;שאל את
              העוזר&quot;). כדי לענות, נשלחות לספק הבינה המלאכותית (
              <span lang="en">Google Gemini</span>) עד 30 ההודעות האחרונות בחדר, יחד עם שמות
              הכותבים, ואם צורף לחדר קובץ תרגיל — גם הוא. אל תכתבו בחדר מידע רגיש שאינכם רוצים
              שיישלח לעיבוד כזה.
            </p>
          </section>

          <section aria-labelledby="share">
            <h2 id="share">עם מי המידע משותף</h2>
            <p>אנחנו נעזרים בספקי שירות שמעבדים מידע עבורנו, רק לצורך הפעלת השירות:</p>
            <ul>
              <li>
                <span lang="en">Supabase</span> — אחסון מסד הנתונים, הקבצים וההתחברות.
              </li>
              <li>
                <span lang="en">Vercel</span> — אירוח האתר.
              </li>
              <li>
                <span lang="en">Google</span> — העוזר החכם (<span lang="en">Gemini</span>), והתחברות
                עם <span lang="en">Google</span> למי שבוחר בה.
              </li>
              <li>
                <span lang="en">Sentry</span> — דיווח על תקלות טכניות.
              </li>
              <li>
                <span lang="en">Resend</span> או ספק דואר יוצא אחר — לשליחת מיילים.
              </li>
            </ul>
            <p className="mt-3">
              חלק מהספקים שומרים מידע בשרתים מחוץ לישראל. נמסור מידע לגורם אחר רק אם נידרש לכך על פי
              דין, או כדי להגן על זכויותינו ועל בטיחות המשתמשים.
            </p>
          </section>

          <section aria-labelledby="security">
            <h2 id="security">אבטחת מידע ושמירתו</h2>
            <p>
              המידע מועבר בחיבור מוצפן, וההרשאות במסד הנתונים מגבילות כל משתמש למידע שמותר לו לראות.
              אין אבטחה מושלמת, אבל אנחנו נוקטים אמצעים סבירים ומקובלים כדי להגן על המידע.
            </p>
            <p className="mt-3">
              אנחנו שומרים את המידע כל עוד החשבון שלכם פעיל, או כל עוד הוא נדרש לצורכי השירות או על
              פי דין. כשמנהל/ת חדר לימוד עוזב/ת, הניהול עובר למשתתף אחר והתוכן נשאר; חדר נמחק עם
              תוכנו כשמנהל/ת החדר מוחק/ת אותו או כשלא נשארו בו משתתפים בעת העזיבה. תוכן של הודעה
              שמחקתם נמחק מהמאגר אחרי 30 יום.
            </p>
            <p className="mt-3">
              <strong>מחיקת חשבון:</strong> אפשר לבקש אותה מעמוד הפרופיל. החשבון מושבת מיד, ואחרי 14
              יום, שבהם אפשר לשחזר אותו, נמחקים פרטי ההתחברות, הפרופיל, התמונה, הטלפון, ההרשמות
              לקורסים, החברויות וההתראות. הודעות ששלחתם ותוכן שיתפתם בחדרים נשארים תחת &quot;משתמש
              שנמחק&quot;. דיווחים ורישומים שנדרשים לאבטחה או לפי דין עשויים להישמר.
            </p>
          </section>

          <section aria-labelledby="rights">
            <h2 id="rights">הזכויות שלכם</h2>
            <ul>
              <li>לעיין במידע שנשמר עליכם ולקבל עותק שלו.</li>
              <li>לבקש לתקן מידע שגוי או לא מעודכן. את רוב פרטי הפרופיל אפשר לערוך בעצמכם.</li>
              <li>למחוק את החשבון ואת המידע שלכם, מעמוד הפרופיל או בפנייה אלינו.</li>
              <li>
                לקבל דיוור שיווקי רק אם הסכמתם לכך, ולבטל את ההסכמה בכל עת בעמוד ההתראות או בפנייה
                אלינו.
              </li>
            </ul>
            <p className="mt-3">
              לכל בקשה כזו, או לכל שאלה בנושא פרטיות, פנו אלינו בכתובת{" "}
              <a href={`mailto:${C.email}`} dir="ltr">
                {C.email}
              </a>
              . נשיב בהקדם, ולכל המאוחר בתוך 30 יום.
            </p>
          </section>

          <section aria-labelledby="minors">
            <h2 id="minors">גיל</h2>
            <p>השירות מיועד לסטודנטים במוסדות להשכלה גבוהה, בני 18 ומעלה.</p>
          </section>

          <section aria-labelledby="changes">
            <h2 id="changes">שינויים במדיניות</h2>
            <p>
              אם נשנה את המדיניות, נעדכן את התאריך בראש העמוד. על שינוי מהותי נודיע גם בשירות או
              במייל.
            </p>
          </section>

          <section aria-labelledby="contact">
            <h2 id="contact">יצירת קשר</h2>
            <p>
              השירות מופעל על ידי {C.operator}. לפניות בנושא פרטיות:{" "}
              <a href={`mailto:${C.email}`} dir="ltr">
                {C.email}
              </a>
              . לפניות בנושא נגישות ראו את <Link href={ACCESSIBILITY_PATH}>הצהרת הנגישות</Link>.
            </p>
          </section>
        </article>
      </main>

      <SiteFooter />
    </div>
  );
}
