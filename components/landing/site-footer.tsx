import Link from "next/link";
import { LogoWordmark } from "@/components/brand/logo";

// "תנאי שימוש · פרטיות" stay plain text until those pages exist.
export function SiteFooter() {
  return (
    <footer className="mx-auto mt-auto flex w-full max-w-[1440px] flex-col items-center gap-4 px-4 pt-16 pb-10 text-sm text-muted-foreground sm:flex-row sm:justify-between md:px-10 xl:px-[120px]">
      <Link href="/" aria-label="StuGether — דף הבית" className="rounded-lg">
        <LogoWordmark />
      </Link>
      <span>© {new Date().getFullYear()} StuGether · תנאי שימוש · פרטיות</span>
    </footer>
  );
}
