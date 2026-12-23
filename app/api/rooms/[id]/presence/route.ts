import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { touchRoomPresence } from "@/lib/repositories/rooms";

// "I am inside this room" (every 45s) and, with ?leaving=1, "I just left". A
// route and not a Server Action: the leaving report is sent with sendBeacon
// while the tab is closing. Session cookies are SameSite=Lax, so another site
// cannot post this.
export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const roomId = z
    .string()
    .uuid()
    .safeParse((await params).id);
  if (!roomId.success) return new NextResponse(null, { status: 400 });

  const supabase = await createClient();
  const leaving = request.nextUrl.searchParams.get("leaving") === "1";
  try {
    // The RPC rejects anonymous / inactive callers and ignores non-members.
    await touchRoomPresence(supabase, roomId.data, leaving);
  } catch {
    return new NextResponse(null, { status: 403 });
  }
  return new NextResponse(null, { status: 204 });
}
