"use client";

import { useRef, useState, useSyncExternalStore, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FormError } from "@/components/ui/form-error";
import { AuthShell } from "@/components/auth/auth-shell";
import { AuthDivider, GoogleButton } from "@/components/auth/google-button";
import { signIn } from "@/lib/auth/actions";
import { safeNextPath } from "@/lib/auth/next-path";

const noSubscribe = () => () => {};
const AUTH_ERROR = "ההתחברות לא הושלמה. נסו שוב";

function nextPath(): string | null {
  return safeNextPath(new URLSearchParams(window.location.search).get("next"));
}

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [isPending, startTransition] = useTransition();
  const emailRef = useRef<HTMLInputElement>(null);

  // ?auth_error=1 comes from /auth/callback (expired link, Google sign-in
  // cancelled). Read from the URL on the client: there is none at prerender.
  const authError = useSyncExternalStore(
    noSubscribe,
    () => new URLSearchParams(window.location.search).has("auth_error"),
    () => false,
  );
  const error = submitError ?? (authError && !submitted ? AUTH_ERROR : null);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitted(true);
    setSubmitError(null);
    startTransition(async () => {
      const result = await signIn(email, password);
      if (!result.ok) {
        // Shown in place and announced; focus goes back to the first field
        // (the submit button was disabled while pending, which drops focus).
        setSubmitError(result.error ?? "ההתחברות נכשלה. נסו שוב");
        emailRef.current?.focus();
        return;
      }
      router.push(nextPath() ?? "/dashboard");
    });
  }

  return (
    <AuthShell title="ברוכים השבים 👋" subtitle="התחברו כדי להמשיך ללמוד ביחד">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="email">אימייל</Label>
          <Input
            ref={emailRef}
            id="email"
            type="email"
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? "login-error" : undefined}
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            className="h-11"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="password">סיסמה</Label>
          <Input
            id="password"
            type="password"
            autoComplete="current-password"
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? "login-error" : undefined}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            className="h-11"
          />
        </div>
        <FormError id="login-error" message={error} />
        <Button
          type="submit"
          variant="gradient"
          className="h-12 w-full text-base"
          disabled={isPending}
        >
          {isPending ? "מתחבר..." : "התחברות"}
        </Button>
      </form>

      <AuthDivider />
      <GoogleButton />

      <p className="mt-6 text-center text-sm text-muted-foreground">
        עדיין אין לך חשבון?{" "}
        <Link href="/signup" className="font-medium text-primary hover:underline">
          הרשמה
        </Link>
      </p>
    </AuthShell>
  );
}
