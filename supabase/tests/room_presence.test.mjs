// supabase/tests/room_presence.test.mjs
// 20261224000001_room_owner_handoff_presence.sql — list_open_rooms reports how
// many members (other than the caller) are inside the room right now, not just
// somewhere on the site, for "חדרים פעילים עכשיו".
import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import { createDb } from "./db.mjs";
import { U, COURSE, ROOM } from "./fixtures.mjs";

const OPEN_ROOM = "00000000-0000-0000-0005-000000000003"; // MATH-110, opened by a5

let base;
before(async () => {
  base = await createDb();
});
after(async () => {
  await base?.close();
});

async function fresh(t) {
  const db = await base.fork();
  t.after(() => db.close());
  return db;
}

const listFor = (db, user) =>
  db.asUser(user, async (tx) => {
    const r = await tx.query(
      "select room_id::text, online_members::int, creator_avatar from public.list_open_rooms($1)",
      [[COURSE.math110]],
    );
    return r.rows.find((x) => x.room_id === OPEN_ROOM);
  });

const touch = (db, user, leaving = false, roomId = OPEN_ROOM) =>
  db.asUser(
    user,
    (tx) => tx.query("select public.touch_room_presence($1, $2)", [roomId, leaving]),
    {
      commit: true,
    },
  );

test("presence: counted while inside the room, gone as soon as it is left", async (t) => {
  const db = await fresh(t);
  // Online on the site, but not in the room: not counted.
  await db.query("update public.profiles set last_seen_at = now() where id = $1", [U.a5]);
  assert.equal((await listFor(db, U.a1)).online_members, 0);

  await touch(db, U.a5);
  assert.equal((await listFor(db, U.a1)).online_members, 1);

  await touch(db, U.a5, true);
  assert.equal((await listFor(db, U.a1)).online_members, 0);
});

test("presence: a tab that stopped reporting expires after 150 seconds", async (t) => {
  const db = await fresh(t);
  const age = (interval) =>
    db.query(
      `update public.room_members set last_in_room_at = now() - interval '${interval}' where room_id = $1 and user_id = $2`,
      [OPEN_ROOM, U.a5],
    );
  await age("140 seconds");
  assert.equal((await listFor(db, U.a1)).online_members, 1);
  await age("160 seconds");
  assert.equal((await listFor(db, U.a1)).online_members, 0);
});

test("presence: the caller is never counted", async (t) => {
  const db = await fresh(t);
  await touch(db, U.a5);
  const own = await listFor(db, U.a5);
  assert.ok(own, "a5 sees its own open room");
  assert.equal(own.online_members, 0);
});

test("touch_room_presence: a non-member changes nothing", async (t) => {
  const db = await fresh(t);
  await touch(db, U.a4, false, ROOM.r1);
  const rows = await db.query(
    "select 1 from public.room_members where room_id = $1 and last_in_room_at is not null",
    [ROOM.r1],
  );
  assert.equal(rows.rows.length, 0);
});

test("list_open_rooms shows the current owner once the creator has left", async (t) => {
  const db = await fresh(t);
  await db.query(
    "insert into public.room_members (room_id, user_id, role) values ($1, $2, 'member')",
    [OPEN_ROOM, U.a2],
  );
  await db.asUser(U.a5, (tx) => tx.query("select public.leave_room($1)", [OPEN_ROOM]), {
    commit: true,
  });
  const row = await db.asUser(U.a1, async (tx) => {
    const r = await tx.query(
      "select room_id::text, created_by::text from public.list_open_rooms($1)",
      [[COURSE.math110]],
    );
    return r.rows.find((x) => x.room_id === OPEN_ROOM);
  });
  assert.equal(row.created_by, U.a2);
});
