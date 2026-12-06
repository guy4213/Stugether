import type { Metadata } from "next";
import Link from "next/link";
import { SiteFooter } from "@/components/app/site-footer";

export const metadata: Metadata = { title: "העמוד לא נמצא" };

// 404 for the whole app (also what notFound() renders): a real page with a
// main landmark, a heading and a way back, instead of the framework default.
export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <main
        id="main-content"
        className="flex flex-1 flex-col items-center justify-center gap-4 px-4 py-16 text-center"
      >
        <p className="text-6xl font-extrabold text-primary tabular-nums" aria-hidden>
          404
        </p>
        <h1 className="text-2xl font-bold">העמוד לא נמצא</h1>
        <p className="max-w-md text-muted-foreground">
          ייתכן שהקישור שגוי, או שהעמוד הוסר או שאין לכם גישה אליו.
        </p>
        <Link
          href="/dashboard"
          className="inline-flex min-h-11 items-center rounded-full bg-primary px-6 font-semibold text-primary-foreground hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none"
        >
          חזרה לדף הבית
        </Link>
      </main>
      <SiteFooter />
    </div>
  );
}
