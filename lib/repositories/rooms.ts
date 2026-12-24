import type { SupabaseClient } from "@supabase/supabase-js";
import { listPublicProfiles, type PublicProfile } from "./profiles";

export interface Room {
  id: string;
  course_id: string;
  created_by: string;
  name: string;
  topic: string | null;
  // "archived" was removed (20261112000014): active or closed (final).
  status: "active" | "closed";
  ai_enabled: boolean;
  is_open: boolean;
  last_message_at: string | null;
  created_at: string;
  archived_at: string | null;
  archived_by: string | null;
  archived_by_admin: boolean;
}

export interface RoomMember {
  room_id: string;
  user_id: string;
  role: "owner" | "member";
  joined_at: string;
  left_at: string | null;
  last_read_at: string | null;
  profile: PublicProfile | null;
}

export async function getRoom(client: SupabaseClient, roomId: string): Promise<Room | null> {
  const { data, error } = await client.from("rooms").select("*").eq("id", roomId).maybeSingle();
  if (error) throw error;
  return data as Room | null;
}

// Rooms the caller is an ACTIVE member of (left_at IS NULL), most recently
// active first (rooms with no messages yet sort last).
export async function listMyActiveRooms(client: SupabaseClient, userId: string): Promise<Room[]> {
  const { data, error } = await client
    .from("room_members")
    .select("room:rooms(*)")
    .eq("user_id", userId)
    .is("left_at", null)
    .order("last_message_at", { foreignTable: "rooms", ascending: false, nullsFirst: false });
  if (error) throw error;
  return (data as unknown as { room: Room }[]).map((row) => row.room);
}

// Active room counts per course, for the catalog page's "N active rooms"
// badge. rooms_select_member_or_admin RLS hides rooms from non-members, so a
// plain SELECT on "rooms" would undercount for a browsing (not-yet-joined)
// student — this wraps count_active_rooms_by_course(), which exposes only
// the aggregate (see 20260923000002_favorites_progress_tests.sql).
export async function countActiveRoomsByCourseIds(
  client: SupabaseClient,
  courseIds: string[],
): Promise<Record<string, number>> {
  if (courseIds.length === 0) return {};
  const { data, error } = await client.rpc("count_active_rooms_by_course", {
    p_course_ids: courseIds,
  });
  if (error) throw error;

  const counts: Record<string, number> = {};
  for (const row of data as { course_id: string; room_count: number }[]) {
    counts[row.course_id] = row.room_count;
  }
  return counts;
}

// INSERT into rooms only — a DB trigger (handle_new_room) auto-adds the
// creator as the 'owner' room_members row; do not insert that row here.
export async function createRoom(
  client: SupabaseClient,
  input: {
    courseId: string;
    name: string;
    topic?: string | null;
    createdBy: string;
    isOpen?: boolean;
  },
): Promise<Room> {
  const { data, error } = await client
    .from("rooms")
    .insert({
      course_id: input.courseId,
      name: input.name,
      topic: input.topic ?? null,
      created_by: input.createdBy,
      is_open: input.isOpen ?? false,
    })
    .select("*")
    .single();
  if (error) throw error;
  return data as Room;
}

// Member profile info comes from the public_profiles VIEW, not "profiles":
// the caller can see full "profiles" rows only for themself (or if admin),
// but every active room member is visible via public_profiles (shares_room_with).
// public_profiles has no FK to room_members for PostgREST to auto-embed, so
// this is two queries: room_members, then a batched public_profiles lookup.
export async function listRoomMembers(
  client: SupabaseClient,
  roomId: string,
): Promise<RoomMember[]> {
  const { data, error } = await client
    .from("room_members")
    .select("room_id, user_id, role, joined_at, left_at, last_read_at")
    .eq("room_id", roomId)
    .order("joined_at");
  if (error) throw error;

  const members = data as Omit<RoomMember, "profile">[];
  if (members.length === 0) return [];

  const profiles = await listPublicProfiles(
    client,
    members.map((m) => m.user_id),
  );
  const profileById = new Map(profiles.map((p) => [p.id, p]));

  return members.map((m) => ({ ...m, profile: profileById.get(m.user_id) ?? null }));
}

// Wraps update_room(p_room_id, p_name, p_topic, p_ai_enabled, p_is_open):
// owner of an active room, or super_admin. Omitted fields leave that column
// unchanged; an empty-after-trim topic clears it. Undefined fields are NULL.
export async function updateRoom(
  client: SupabaseClient,
  roomId: string,
  input: { name?: string; topic?: string | null; aiEnabled?: boolean; isOpen?: boolean },
): Promise<void> {
  const { error } = await client.rpc("update_room", {
    p_room_id: roomId,
    p_name: input.name ?? null,
    p_topic: input.topic ?? null,
    p_ai_enabled: input.aiEnabled ?? null,
    p_is_open: input.isOpen ?? null,
  });
  if (error) throw error;
}

// Wraps set_room_status(p_room_id, p_status): owner or super_admin.
export async function setRoomStatus(
  client: SupabaseClient,
  roomId: string,
  status: "active" | "closed",
): Promise<void> {
  const { error } = await client.rpc("set_room_status", {
    p_room_id: roomId,
    p_status: status,
  });
  if (error) throw error;
}

export interface LeaveRoomResult {
  /** The room and all its content were deleted. */
  roomDeleted: boolean;
  /** Storage paths ('room-files' bucket) of the deleted room's exercises. */
  filePaths: string[];
}

// Wraps leave_room(p_room_id): the owner leaving hands the room over, and it is
// deleted only when nobody is left (20261224000001).
export async function leaveRoom(client: SupabaseClient, roomId: string): Promise<LeaveRoomResult> {
  const { data, error } = await client.rpc("leave_room", { p_room_id: roomId });
  if (error) throw error;
  const result = (data ?? {}) as { room_deleted?: boolean; file_paths?: string[] | null };
  return { roomDeleted: result.room_deleted === true, filePaths: result.file_paths ?? [] };
}

// Wraps delete_room(p_room_id): the current owner only, for everyone.
export async function deleteRoom(client: SupabaseClient, roomId: string): Promise<LeaveRoomResult> {
  const { data, error } = await client.rpc("delete_room", { p_room_id: roomId });
  if (error) throw error;
  const result = (data ?? {}) as { file_paths?: string[] | null };
  return { roomDeleted: true, filePaths: result.file_paths ?? [] };
}

// Wraps touch_room_presence(p_room_id, p_leaving): "I am inside this room".
export async function touchRoomPresence(
  client: SupabaseClient,
  roomId: string,
  leaving: boolean,
): Promise<void> {
  const { error } = await client.rpc("touch_room_presence", {
    p_room_id: roomId,
    p_leaving: leaving,
  });
  if (error) throw error;
}

// Wraps remove_room_member(p_room_id, p_user_id): owner only.
export async function removeMember(
  client: SupabaseClient,
  roomId: string,
  userId: string,
): Promise<void> {
  const { error } = await client.rpc("remove_room_member", {
    p_room_id: roomId,
    p_user_id: userId,
  });
  if (error) throw error;
}

export interface OpenRoom {
  room_id: string;
  course_id: string;
  name: string;
  topic: string | null;
  created_by: string;
  creator_name: string;
  member_count: number;
  is_member: boolean;
  last_message_at: string | null;
  created_at: string;
  creator_avatar: string | null;
  /** Active members inside the room right now, the caller excluded. */
  online_members: number;
}

// Open rooms of courses the caller is enrolled in. Wraps list_open_rooms():
// rooms RLS hides rooms from non-members, see 20260925000001_mockup_features.sql.
export async function listOpenRooms(
  client: SupabaseClient,
  courseIds: string[],
): Promise<OpenRoom[]> {
  if (courseIds.length === 0) return [];
  const { data, error } = await client.rpc("list_open_rooms", { p_course_ids: courseIds });
  if (error) throw error;
  return (data as OpenRoom[]).map((r) => ({
    ...r,
    member_count: Number(r.member_count),
    online_members: Number(r.online_members ?? 0),
  }));
}

// Active members of several rooms the caller belongs to (room_members RLS
// returns rows of my rooms only), for the avatars on room cards.
export async function listActiveMembersOfRooms(
  client: SupabaseClient,
  roomIds: string[],
): Promise<
  {
    room_id: string;
    user_id: string;
    full_name: string;
    avatar_url: string | null;
    last_seen_at: string | null;
    last_in_room_at: string | null;
  }[]
> {
  if (roomIds.length === 0) return [];
  const { data, error } = await client
    .from("room_members")
    .select("room_id, user_id, last_in_room_at")
    .in("room_id", roomIds)
    .is("left_at", null);
  if (error) throw error;
  const rows = data as { room_id: string; user_id: string; last_in_room_at: string | null }[];
  const profiles = await listPublicProfiles(client, [...new Set(rows.map((r) => r.user_id))]);
  const byId = new Map(profiles.map((p) => [p.id, p]));
  return rows.map((r) => ({
    ...r,
    full_name: byId.get(r.user_id)?.full_name ?? "סטודנט/ית",
    avatar_url: byId.get(r.user_id)?.avatar_url ?? null,
    last_seen_at: byId.get(r.user_id)?.last_seen_at ?? null,
  }));
}

// "עדכנו כשמתפנה" (20261030000002_room_seat_watches.sql).
export async function listMySeatWatches(client: SupabaseClient): Promise<string[]> {
  const { data, error } = await client.from("room_seat_watches").select("room_id");
  if (error) throw error;
  return (data as { room_id: string }[]).map((r) => r.room_id);
}

export async function watchRoomSeat(
  client: SupabaseClient,
  roomId: string,
  watch: boolean,
): Promise<void> {
  const { error } = await client.rpc("watch_room_seat", { p_room_id: roomId, p_watch: watch });
  if (error) throw error;
}

// room id -> course id, for rooms the caller can see (members, read-only
// rooms included). The progress tab groups my messages by course with it.
export async function listRoomCourseIds(
  client: SupabaseClient,
  roomIds: string[],
): Promise<Map<string, string>> {
  if (roomIds.length === 0) return new Map();
  const { data, error } = await client.from("rooms").select("id, course_id").in("id", roomIds);
  if (error) throw error;
  return new Map((data as { id: string; course_id: string }[]).map((r) => [r.id, r.course_id]));
}
