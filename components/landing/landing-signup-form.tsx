"use client";

import { useId, useState, useTransition } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { cn } from "cn";
import { signInWithGoogle } from "@/lib/auth/actions";
import { signUpAndCheckSession } from "@/lib/auth/signup-actions";
import { FOCUS } from "@/components/landing/landing-ui";

const FIELD =
  "h-14 w-full rounded-[14px] border-[1.5px] border-lp-line bg-lp-field px-5 text-[16px] text-lp-ink outline-none placeholder:text-lp-hint focus-visible:border-primary focus-visible:ring-3 focus-visible:ring-primary/20";

// The landing page's signup card body. Same flow as /signup (SPEC §4.1); the
// full name only prefills the onboarding wizard's first step.
export function LandingSignupForm() {
  const router = useRouter();
  const id = useId();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [isGooglePending, startGoogle] = useTransition();

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!agreed) {
      toast.error("יש לאשר את תנאי השימוש ומדיניות הפרטיות");
      return;
    }

    startTransition(async () => {
      const result = await signUpAndCheckSession(email, password, fullName);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      if (result.hasSession) {
        router.push("/onboarding");
      } else {
        toast.success("נרשמת בהצלחה! בדוק/י את המייל שלך כדי לאמת את החשבון.");
        router.push("/login");
      }
    });
  }

  function handleGoogle() {
    startGoogle(async () => {
      const result = await signInWithGoogle(null);
      if (result && !result.ok) toast.error(result.error);
    });
  }

  return (
    <div className="flex flex-col px-5 pt-10 pb-8 sm:px-10 sm:pt-16 sm:pb-[41px]">
      <button
        type="button"
        onClick={handleGoogle}
        disabled={isGooglePending}
        className={cn(
          "flex h-[58px] items-center justify-center gap-2.5 rounded-[14px] border-[1.5px] border-lp-line bg-white text-[17px] font-bold text-lp-ink transition-colors hover:bg-lp-field disabled:opacity-60",
          FOCUS,
        )}
      >
        {isGooglePending ? "מעביר ל-Google..." : "הרשמה עם Google"}
        <span aria-hidden className="font-lp-ui text-[22px] font-black text-[#4285f4]">
          G
        </span>
      </button>

      <div className="my-5 flex h-5 items-center gap-3 font-lp-ui text-[14px] text-lp-hint">
        <span className="h-px flex-1 bg-lp-line" aria-hidden />
        או
        <span className="h-px flex-1 bg-lp-line" aria-hidden />
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col">
        <label htmlFor={`${id}-name`} className="sr-only">
          שם מלא
        </label>
        <input
          id={`${id}-name`}
          name="fullName"
          autoComplete="name"
          placeholder="שם מלא"
          maxLength={120}
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          className={FIELD}
        />
        <label htmlFor={`${id}-email`} className="sr-only">
          אימייל
        </label>
        <input
          id={`${id}-email`}
          name="email"
          type="email"
          autoComplete="email"
          placeholder="אימייל"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className={cn(FIELD, "mt-3")}
        />
        <label htmlFor={`${id}-password`} className="sr-only">
          סיסמה (לפחות 8 תווים)
        </label>
        <input
          id={`${id}-password`}
          name="password"
          type="password"
          autoComplete="new-password"
          placeholder="סיסמה"
          required
          minLength={8}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className={cn(FIELD, "mt-3")}
        />

        <label className="mt-[18px] flex cursor-pointer items-center gap-2.5 text-[14px] text-lp-slate">
          <input
            type="checkbox"
            checked={agreed}
            onChange={(e) => setAgreed(e.target.checked)}
            className="peer sr-only"
          />
          <span
            aria-hidden
            className="relative size-[22px] shrink-0 rounded-md border-[1.5px] border-lp-line bg-white peer-checked:border-transparent peer-focus-visible:ring-3 peer-focus-visible:ring-primary/40"
          >
            {agreed && (
              <Image
                src="/landing/signup-checkbox.svg"
                alt=""
                width={22}
                height={22}
                className="absolute -inset-[1.5px]"
              />
            )}
          </span>
          אני מסכים/ה לתנאי השימוש ולמדיניות הפרטיות
        </label>

        <button
          type="submit"
          disabled={isPending}
          className={cn(
            "mt-[22px] flex h-[60px] items-center justify-center gap-2.5 rounded-[14px] bg-primary text-[18px] font-bold text-white drop-shadow-[0px_4px_5.1px_rgba(0,0,0,0.14)] transition-[filter] hover:brightness-105 disabled:opacity-70",
            FOCUS,
          )}
        >
          {isPending ? "יוצר חשבון..." : "מתחילים ללמוד ביחד"}
          <Image src="/landing/signup-arrow.svg" alt="" width={14} height={18} />
        </button>
      </form>

      <p className="mt-[26px] text-center text-[15px] text-lp-ink">
        כבר יש לך חשבון?{" "}
        <Link href="/login" className={cn("rounded font-bold hover:text-primary", FOCUS)}>
          התחברות
        </Link>
      </p>
    </div>
  );
}
