import type { Metadata } from "next";
import Link from "next/link";
import { SiteFooter } from "@/components/app/site-footer";
import { LegalDocument } from "@/components/legal/legal-document";
import { PRIVACY_BLOCKS } from "@/lib/legal/privacy-content";

export const metadata: Metadata = { title: "מדיניות פרטיות" };

// Privacy policy: the lawyer's final wording (29.12.2026), in
// lib/legal/privacy-content.ts; the update date is its last line. Keep it in
// step with what the code collects and who receives it.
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
        <article className="mx-auto max-w-3xl space-y-6 leading-relaxed text-foreground [&_a]:font-medium [&_a]:text-primary [&_a]:underline [&_a]:underline-offset-4">
          <header className="space-y-2">
            <h1 className="text-3xl font-extrabold">מדיניות פרטיות</h1>
          </header>
          <LegalDocument blocks={PRIVACY_BLOCKS} />
        </article>
      </main>

      <SiteFooter />
    </div>
  );
}
