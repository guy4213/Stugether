import Link from "next/link";
import { cn } from "cn";
import { PRIVACY_PATH } from "@/lib/legal/privacy";

// The notice shown where personal data is collected (Privacy Protection Law
// §11): whether it is compulsory, what it is for and who receives it. The full
// text is on /privacy.
const TEXT = {
  signup:
    "אינכם חייבים על פי חוק למסור את הפרטים, אבל בלעדיהם לא ניתן לפתוח חשבון. הם משמשים להפעלת השירות ונשמרים אצל ספקי האחסון שלנו.",
  onboarding:
    "אינכם חייבים על פי חוק למסור את הפרטים, אבל בלעדיהם לא נוכל להציע לכם שותפים. פרטי הלימודים והתחביבים גלויים לסטודנטים אחרים; הטלפון לא.",
  profile:
    'מילוי הפרטים אינו חובה על פי חוק. הם משמשים להתאמת שותפים; הטלפון וה"אודות" אינם גלויים לסטודנטים אחרים.',
  ai: "פנייה לעוזר שולחת את ההודעות האחרונות בחדר לספק הבינה המלאכותית.",
} as const;

export function PrivacyNotice({
  context,
  className,
}: {
  context: keyof typeof TEXT;
  className?: string;
}) {
  return (
    <p className={cn("text-xs leading-relaxed text-muted-foreground", className)}>
      {TEXT[context]}{" "}
      <Link
        href={PRIVACY_PATH}
        target="_blank"
        className="font-medium text-primary underline underline-offset-2"
      >
        מדיניות הפרטיות
        <span className="sr-only"> (נפתח בלשונית חדשה)</span>
      </Link>
    </p>
  );
}
