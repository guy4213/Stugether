"use client";

import { useEffect, useRef } from "react";
import { claimSignupConversion } from "@/lib/analytics/actions";
import { readAttribution, trackCompleteRegistration } from "@/lib/analytics/meta-pixel";

// Mounted by the onboarding wizard, the first page of every new account.
// The server claims the conversion once per account (and saves the ad
// source); only then does CompleteRegistration fire.
export function SignupConversion() {
  const done = useRef(false);
  useEffect(() => {
    if (done.current) return;
    done.current = true;
    claimSignupConversion(readAttribution())
      .then((user) => {
        if (user) trackCompleteRegistration(user);
      })
      .catch(() => {});
  }, []);
  return null;
}
