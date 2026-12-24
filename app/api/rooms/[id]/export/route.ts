import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { getRoom, listRoomMembers } from "@/lib/repositories/rooms";
import { listRoomMessages, type Message } from "@/lib/repositories/messages";
import { listPublicProfiles } from "@/lib/repositories/profiles";
import { formatConversation } from "@/lib/rooms/export";

const BATCH = 500;

// "הורדת השיחה": every active member, with their own RLS-scoped client.
export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const roomId = z
    .string()
    .uuid()
    .safeParse((await params).id);
  if (!roomId.success) return new NextResponse(null, { status: 404 });

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "יש להתחבר מחדש" }, { status: 401 });

  const room = await getRoom(supabase, roomId.data);
  const members = room ? await listRoomMembers(supabase, roomId.data) : [];
  if (!room || !members.some((m) => m.user_id === user.id && !m.left_at)) {
    return NextResponse.json({ error: "החדר לא נמצא" }, { status: 404 });
  }

  const messages: Message[] = [];
  let before: { createdAt: string; id: string } | undefined;
  for (;;) {
    const batch = await listRoomMessages(supabase, room.id, { before, limit: BATCH });
    messages.push(...batch);
    const oldest = batch.at(-1);
    if (batch.length < BATCH || !oldest) break;
    before = { createdAt: oldest.created_at, id: oldest.id };
  }
  messages.reverse();

  const senders = [...new Set(messages.flatMap((m) => (m.sender_id ? [m.sender_id] : [])))];
  const profiles = await listPublicProfiles(supabase, senders);
  const names = new Map(profiles.map((p) => [p.id, p.full_name]));

  return new NextResponse(formatConversation(room.name, messages, names), {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Content-Disposition": `attachment; filename="conversation.txt"; filename*=UTF-8''${encodeURIComponent(`${room.name}.txt`)}`,
      "Cache-Control": "private, no-store",
    },
  });
}
