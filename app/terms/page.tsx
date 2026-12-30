import type { Metadata } from "next";
import Link from "next/link";
import { SiteFooter } from "@/components/app/site-footer";
import { LegalDocument } from "@/components/legal/legal-document";
import { TERMS_LAST_UPDATED } from "@/lib/legal/terms";
import { TERMS_BLOCKS } from "@/lib/legal/terms-content";

export const metadata: Metadata = { title: "תנאי שימוש" };

const UPDATED = new Intl.DateTimeFormat("he-IL", { dateStyle: "long" }).format(
  new Date(`${TERMS_LAST_UPDATED}T12:00:00`),
);

// Terms of use: the lawyer's final wording (29.12.2026), in
// lib/legal/terms-content.ts. Bump TERMS_VERSION when it changes.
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
        <article className="mx-auto max-w-3xl space-y-6 leading-relaxed text-foreground [&_a]:font-medium [&_a]:text-primary [&_a]:underline [&_a]:underline-offset-4">
          <header className="space-y-2">
            <h1 className="text-3xl font-extrabold">תנאי שימוש</h1>
            <p className="text-muted-foreground">עודכנו לאחרונה: {UPDATED}</p>
          </header>
          <LegalDocument blocks={TERMS_BLOCKS} />
        </article>
      </main>

      <SiteFooter />
    </div>
  );
}
