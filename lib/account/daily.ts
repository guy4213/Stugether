import "server-only";
import * as Sentry from "@sentry/nextjs";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  deleteAuthUser,
  listAccountsDueForDeletion,
  purgeDeletedMessages,
} from "@/lib/repositories/account";
import { removeUserAvatars } from "@/lib/storage/server";
import { DELETION_GRACE_DAYS } from "@/lib/account/constants";

// The daily job (app/api/cron/daily). Safe to run twice: a deleted account is
// no longer due, and a purged message is not purged again. One account that
// fails is reported and retried the next day.
export async function runDailyCleanup() {
  const admin = createAdminClient();
  const cutoff = new Date(Date.now() - DELETION_GRACE_DAYS * 86_400_000);

  let deleted = 0;
  let failed = 0;
  for (const userId of await listAccountsDueForDeletion(admin, cutoff)) {
    try {
      await removeUserAvatars(userId);
      await deleteAuthUser(admin, userId);
      deleted++;
    } catch (err) {
      failed++;
      Sentry.captureException(err, { extra: { user_id: userId } });
    }
  }

  const purged = await purgeDeletedMessages(admin);
  return { deleted, failed, purged };
}
