// supabase/tests/reports.test.mjs
// 20261224000002_reports_admin_audit.sql — who may report what, what the admin
// sees, and what gets recorded.
import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import { createDb } from "./db.mjs";
import { U, ROOM, MSG } from "./fixtures.mjs";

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

const report = (db, user, type, target, reason = "spam", detail = null) =>
  db.asUser(
    user,
    (tx) =>
      tx.one("select public.submit_report($1, $2, $3, $4) id", [type, target, reason, detail]),
    { commit: true },
  );
const refused = (db, user, type, target, code) =>
  db.asUser(user, (tx) =>
    tx.expectError("select public.submit_report($1, $2, 'spam')", [type, target], code),
  );
const audit = async (db) =>
  (
    await db.query(
      "select action from public.admin_audit_log where actor_id is not null order by id",
    )
  ).rows.map((r) => r.action);

test("a member reports a room message: the server copies the text", async (t) => {
  const db = await fresh(t);
  const { id } = await report(db, U.a2, "room_message", MSG.r1_a1, "harassment", " עזרה ");
  const row = await db.one("select * from public.reports where id = $1", [id]);
  const message = await db.one("select content, sender_id from public.messages where id = $1", [
    MSG.r1_a1,
  ]);
  assert.equal(row.content_snapshot, message.content);
  assert.equal(row.target_user_id, message.sender_id);
  assert.equal(row.room_id, ROOM.r1);
  assert.equal(row.detail, "עזרה");
});

test("nobody reports what they cannot see, or themselves", async (t) => {
  const db = await fresh(t);
  await refused(db, U.a4, "room_message", MSG.r1_a1, "TARGET_NOT_FOUND");
  await refused(db, U.a4, "room", ROOM.r1, "TARGET_NOT_FOUND");
  await refused(db, U.a1, "room_message", MSG.r1_a1, "CANNOT_REPORT_SELF");
  await refused(db, U.a1, "user", U.a1, "CANNOT_REPORT_SELF");
});

test("a duplicate open report is refused, and there is a daily limit", async (t) => {
  const db = await fresh(t);
  await report(db, U.a2, "user", U.a1);
  await refused(db, U.a2, "user", U.a1, "ALREADY_REPORTED");
  for (let i = 0; i < 9; i++) await report(db, U.a2, "general", null, "bug");
  await db.asUser(U.a2, (tx) =>
    tx.expectError("select public.submit_report('general', null, 'bug')", [], "REPORT_LIMIT"),
  );
});

test("students read no reports and cannot write them directly", async (t) => {
  const db = await fresh(t);
  await report(db, U.a2, "user", U.a1);
  await db.asUser(U.a2, async (tx) => {
    assert.equal((await tx.query("select id from public.reports")).rows.length, 0);
    await tx.expectError(
      "insert into public.reports (target_type, reason) values ('general', 'bug')",
      [],
      "permission denied",
    );
  });
});

test("the admin lists reports, and the content only through a recorded opening", async (t) => {
  const db = await fresh(t);
  const { id } = await report(db, U.a2, "room_message", MSG.r1_a1);
  await db.asUser(U.admin, async (tx) => {
    assert.equal((await tx.query("select id, status from public.reports")).rows.length, 1);
    await tx.expectError("select content_snapshot from public.reports", [], "permission denied");
    assert.equal((await tx.query("select 1 from public.messages")).rows.length, 0);
  });
  const opened = await db.asUser(
    U.admin,
    (tx) => tx.one("select public.admin_open_report($1) r", [id]),
    { commit: true },
  );
  assert.ok(opened.r.content_snapshot);
  await db.asUser(
    U.admin,
    (tx) => tx.query("select public.admin_handle_report($1, 'handled', 'טופל')", [id]),
    { commit: true },
  );
  const row = await db.one("select status, handled_by from public.reports where id = $1", [id]);
  assert.deepEqual([row.status, row.handled_by], ["handled", U.admin]);
  assert.deepEqual(await audit(db), ["report_viewed", "report_handled"]);
  await db.asUser(U.a2, (tx) =>
    tx.expectError("select public.admin_open_report($1)", [id], "NOT_ALLOWED"),
  );
});

test("admin changes are recorded; students see nothing of the log", async (t) => {
  const db = await fresh(t);
  await db.asUser(
    U.admin,
    (tx) => tx.query("update public.profiles set is_active = false where id = $1", [U.a3]),
    { commit: true },
  );
  assert.deepEqual(await audit(db), ["user_deactivated"]);
  await db.asUser(U.a1, async (tx) => {
    assert.equal((await tx.query("select 1 from public.admin_audit_log")).rows.length, 0);
    await tx.expectError("select public.admin_log_user_view($1)", [U.a2], "NOT_ALLOWED");
  });
});
