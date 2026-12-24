"use server";

import * as Sentry from "@sentry/nextjs";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/auth/session";
import {
  cancelAccountDeletion,
  requestAccountDeletion,
  setMarketingConsent,
} from "@/lib/repositories/account";
import { DELETION_CONFIRM_WORD } from "@/lib/account/constants";

export type AccountActionResult = { ok: true } | { ok: false; error: string };

const messageOf = (err: unknown) =>
  err instanceof Object && "message" in err ? String(err.message) : "";

export async function deleteMyAccount(confirmation: string): Promise<AccountActionResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "יש להתחבר מחדש" };
  if (confirmation.trim() !== DELETION_CONFIRM_WORD) {
    return { ok: false, error: `כדי לאשר, הקלידו את המילה "${DELETION_CONFIRM_WORD}"` };
  }

  try {
    await requestAccountDeletion(await createClient());
  } catch (err) {
    if (messageOf(err) === "LAST_ADMIN") {
      return { ok: false, error: "אתם האדמין היחיד. מנו אדמין נוסף לפני מחיקת החשבון" };
    }
    Sentry.captureException(err);
    return { ok: false, error: "הבקשה נכשלה. נסו שוב" };
  }
  redirect("/account-deletion");
}

export async function restoreMyAccount(): Promise<AccountActionResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "יש להתחבר מחדש" };

  try {
    await cancelAccountDeletion(await createClient());
  } catch (err) {
    Sentry.captureException(err);
    return { ok: false, error: "השחזור נכשל. נסו שוב" };
  }
  revalidatePath("/", "layout");
  redirect("/dashboard");
}

export async function updateMarketingConsent(consent: boolean): Promise<AccountActionResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "יש להתחבר מחדש" };

  try {
    await setMarketingConsent(await createClient(), consent === true);
  } catch (err) {
    Sentry.captureException(err);
    return { ok: false, error: "השמירה נכשלה. נסו שוב" };
  }
  revalidatePath("/notifications");
  return { ok: true };
}
