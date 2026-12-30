"use server";

import { redirect } from "next/navigation";
import { signOut } from "@/lib/auth/actions";
import { EARLY_ACCESS_LANDING_URL, isEarlyAccessLocked } from "@/lib/auth/early-access-gate";

// Thin wrapper so client components can pass this straight to a <form
// action={...}> without also having to call redirect() themselves.
export async function signOutAndRedirect(): Promise<void> {
  await signOut();
  redirect("/");
}

// "סיום" on the early-access thank-you message: until the launch the account
// waits (lib/auth/early-access-gate.ts), so it signs out and goes back to the
// landing page; after it, on to the dashboard.
export async function finishEarlyAccess(): Promise<void> {
  if (!isEarlyAccessLocked()) redirect("/dashboard");
  await signOut();
  redirect(EARLY_ACCESS_LANDING_URL);
}
