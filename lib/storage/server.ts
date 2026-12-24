import "server-only";
import * as Sentry from "@sentry/nextjs";
import { createAdminClient } from "@/lib/supabase/admin";

// Server-side Storage operations that need the service role. Kept apart from
// lib/storage/index.ts, which runs in the browser.

const ROOM_FILES_BUCKET = "room-files";

// A deleted room's exercise files ("<roomId>/..."): the bucket has no FK to
// rooms and storage.objects cannot be deleted from SQL, so leave_room returns
// the paths and we remove them here. Best-effort: a failure is reported, it
// never fails the leave (the room itself is already gone).
export async function removeRoomFiles(roomId: string, paths: string[]): Promise<void> {
  const own = paths.filter((p) => p.startsWith(`${roomId}/`));
  if (own.length === 0) return;
  try {
    const { error } = await createAdminClient().storage.from(ROOM_FILES_BUCKET).remove(own);
    if (error) throw error;
  } catch (err) {
    Sentry.captureException(err, { extra: { room_id: roomId, files: own.length } });
  }
}

// A deleted account's uploaded photos ("<userId>/..." in the public avatars bucket).
export async function removeUserAvatars(userId: string): Promise<void> {
  const bucket = createAdminClient().storage.from("avatars");
  const { data, error } = await bucket.list(userId, { limit: 1000 });
  if (error) throw error;
  if (!data.length) return;
  const removed = await bucket.remove(data.map((file) => `${userId}/${file.name}`));
  if (removed.error) throw removed.error;
}

// An exercise file for the AI (lib/ai/context.ts), base64 so it can be sent
// inline to Gemini. Room files are capped at 10 MB (MAX_ROOM_FILE_BYTES), so
// the base64 payload stays under Gemini's 20 MB inline request limit.
export async function downloadRoomFileBase64(path: string): Promise<string> {
  const { data, error } = await createAdminClient().storage.from(ROOM_FILES_BUCKET).download(path);
  if (error) throw error;
  return Buffer.from(await data.arrayBuffer()).toString("base64");
}
