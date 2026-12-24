import type { ReactNode } from "react";
import Link from "next/link";
import { cn } from "cn";
import { ACCESSIBILITY_PATH } from "@/lib/accessibility/statement";
import { PRIVACY_PATH } from "@/lib/legal/privacy";
import { TERMS_PATH } from "@/lib/legal/terms";

// Site-wide footer: the accessibility statement must be reachable from every
// page (reg. 35). Kept small so it fits under the app shell and the landing page.
export function SiteFooter({ className, extra }: { className?: string; extra?: ReactNode }) {
  return (
    <footer
      className={cn(
        "border-t border-border bg-card px-4 py-4 text-sm text-muted-foreground",
        className,
      )}
    >
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-x-6 gap-y-2">
        <p>
          © {new Date().getFullYear()} <span lang="en">StuGether</span>
        </p>
        <nav aria-label="קישורי מידע">
          <ul className="flex flex-wrap gap-x-5 gap-y-1">
            <li>
              <Link
                href={ACCESSIBILITY_PATH}
                className="inline-flex min-h-6 items-center rounded-sm font-medium text-foreground underline underline-offset-4 hover:text-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              >
                הצהרת נגישות
              </Link>
            </li>
            <li>
              <Link
                href={PRIVACY_PATH}
                className="inline-flex min-h-6 items-center rounded-sm font-medium text-foreground underline underline-offset-4 hover:text-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              >
                מדיניות פרטיות
              </Link>
            </li>
            <li>
              <Link
                href={TERMS_PATH}
                className="inline-flex min-h-6 items-center rounded-sm font-medium text-foreground underline underline-offset-4 hover:text-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              >
                תנאי שימוש
              </Link>
            </li>
            {extra && <li>{extra}</li>}
          </ul>
        </nav>
      </div>
    </footer>
  );
}
