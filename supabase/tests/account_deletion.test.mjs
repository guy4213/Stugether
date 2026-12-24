// supabase/tests/account_deletion.test.mjs
// 20261224000003_account_deletion_consents.sql — account deletion (14 days to
// restore, then anonymize or remove), phone and consents, deleted-message purge.
import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import { createDb } from "./db.mjs";
import { U, ROOM, MSG, COURSE } from "./fixtures.mjs";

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

const commit = { commit: true };
const rpc = (db, user, sql, params) => db.asUser(user, (tx) => tx.one(sql, params), commit);
const profile = (db, id) => db.one("select * from public.profiles where id = $1", [id]);
const n = async (db, sql, params) => (await db.one(`select count(*)::int n from ${sql}`, params)).n;

const NEW_USER = "00000000-0000-0000-0000-0000000000f1";
async function newUser(db, id = NEW_USER) {
  await db.query("insert into auth.users (id, email, raw_user_meta_data) values ($1, $2, $3)", [
    id,
    `${id.slice(-2)}@stugether.test`,
    JSON.stringify({ full_name: "New Student" }),
  ]);
}

test("requesting deletion disables the account and hands the room over", async (t) => {
  const db = await fresh(t);
  const messages = await n(db, "public.messages where room_id = $1", [ROOM.r1]);
  await rpc(db, U.a1, "select public.request_account_deletion()");

  const p = await profile(db, U.a1);
  assert.equal(p.is_active, false);
  assert.ok(p.deletion_requested_at);
  assert.equal(
    await n(db, "public.room_members where user_id = $1 and left_at is null", [U.a1]),
    0,
  );
  assert.equal(
    await n(db, "public.room_members where room_id = $1 and role = 'owner' and left_at is null", [
      ROOM.r1,
    ]),
    1,
  );
  assert.equal(await n(db, "public.messages where room_id = $1", [ROOM.r1]), messages);
});

test("restore works only for a pending request, not for a suspended account", async (t) => {
  const db = await fresh(t);
  await rpc(db, U.a3, "select public.request_account_deletion()");
  await rpc(db, U.a3, "select public.cancel_account_deletion()");
  const p = await profile(db, U.a3);
  assert.equal(p.is_active, true);
  assert.equal(p.deletion_requested_at, null);

  await db.query("update public.profiles set is_active = false where id = $1", [U.a2]);
  await db.asUser(U.a2, (tx) =>
    tx.expectError("select public.cancel_account_deletion()", "NOT_ALLOWED"),
  );
});

test("the last admin cannot request deletion", async (t) => {
  const db = await fresh(t);
  await db.asUser(U.admin, (tx) =>
    tx.expectError("select public.request_account_deletion()", "LAST_ADMIN"),
  );
});

test("a user cannot write the account columns directly", async (t) => {
  const db = await fresh(t);
  await db.asUser(U.a1, async (tx) => {
    for (const set of [
      "deletion_requested_at = now()",
      "deleted_at = now()",
      "terms_accepted_at = now()",
      "terms_version = 'x'",
      "marketing_consent_at = now()",
    ]) {
      await tx.expectError(
        `update public.profiles set ${set} where id = '${U.a1}'`,
        "PROFILE_PRIVILEGED_COLUMN",
      );
    }
    await tx.expectError(
      `update public.profiles set is_active = false where id = '${U.a1}'`,
      "PROFILE_PRIVILEGED_COLUMN",
    );
    await tx.query(`update public.profiles set phone = '0501234567' where id = '${U.a1}'`);
    await tx.expectError(
      `update public.profiles set phone = 'abc' where id = '${U.a1}'`,
      "profiles_phone_check",
    );
  });
});

test("an admin reactivating a pending account clears the request", async (t) => {
  const db = await fresh(t);
  await rpc(db, U.a3, "select public.request_account_deletion()");
  await db.asUser(
    U.admin,
    (tx) => tx.query("update public.profiles set is_active = true where id = $1", [U.a3]),
    commit,
  );
  assert.equal((await profile(db, U.a3)).deletion_requested_at, null);
});

test("deleting an account with content anonymizes it and keeps others' data", async (t) => {
  const db = await fresh(t);
  await db.query("update public.profiles set phone = '0501234567', bio = 'hi' where id = $1", [
    U.a2,
  ]);
  const conv = (
    await db.one(
      "insert into public.conversations (user_a_id, user_b_id) values ($1, $2) returning id",
      [U.a1, U.a2],
    )
  ).id;
  await db.query(
    "insert into public.direct_messages (conversation_id, sender_id, content) values ($1,$2,'from a1'), ($1,$3,'from a2')",
    [conv, U.a1, U.a2],
  );
  const messages = await n(db, "public.messages", []);

  await db.query("delete from auth.users where id = $1", [U.a2]);

  const p = await profile(db, U.a2);
  assert.equal(p.full_name, "משתמש שנמחק");
  assert.equal(p.phone, null);
  assert.equal(p.bio, null);
  assert.equal(p.is_active, false);
  assert.ok(p.deleted_at);
  assert.equal(await n(db, "public.enrollments where user_id = $1", [U.a2]), 0);
  assert.equal(await n(db, "public.notifications where user_id = $1", [U.a2]), 0);
  assert.equal(await n(db, "public.messages", []), messages);
  assert.equal(await n(db, "public.direct_messages where conversation_id = $1", [conv]), 2);

  // People who knew them see the placeholder name; nobody can bring it back.
  const seen = await db.asUser(U.a1, (tx) =>
    tx.one("select full_name from public.public_profiles where id = $1", [U.a2]),
  );
  assert.equal(seen.full_name, "משתמש שנמחק");
  await db.asUser(U.admin, (tx) =>
    tx.expectError(
      `update public.profiles set is_active = true where id = '${U.a2}'`,
      "ACCOUNT_DELETED",
    ),
  );
});

test("receiving a private message is enough to keep the placeholder profile", async (t) => {
  const db = await fresh(t);
  await newUser(db);
  const conv = (
    await db.one(
      "insert into public.conversations (user_a_id, user_b_id) values ($1, $2) returning id",
      [U.a1, NEW_USER],
    )
  ).id;
  await db.query(
    "insert into public.direct_messages (conversation_id, sender_id, content) values ($1,$2,'hi')",
    [conv, U.a1],
  );
  await db.query("delete from auth.users where id = $1", [NEW_USER]);
  assert.equal(await n(db, "public.direct_messages where conversation_id = $1", [conv]), 1);
  assert.ok((await profile(db, NEW_USER)).deleted_at);
});

test("an account without content is removed entirely, with its lead", async (t) => {
  const db = await fresh(t);
  await newUser(db);
  await db.query("insert into public.enrollments (user_id, course_id) values ($1, $2)", [
    NEW_USER,
    COURSE.cs201,
  ]);
  await db.query(
    "insert into public.early_access_leads (full_name, email, phone, consent_text) values ('New', 'f1@stugether.test', '0501234567', 'v1')",
  );
  await db.query("update public.profiles set onboarded_at = now() where id = $1", [NEW_USER]);
  await db.query("delete from auth.users where id = $1", [NEW_USER]);
  assert.equal(await profile(db, NEW_USER), undefined);
  assert.equal(await n(db, "public.early_access_leads", []), 0);
});

test("phone and consents stay private; onboarding records them", async (t) => {
  const db = await fresh(t);
  await newUser(db);
  const dept = await db.one(
    "select d.id, d.institution_id, c.id course from public.departments d join public.courses c on c.institution_id = d.institution_id and c.is_active join public.institutions i on i.id = d.institution_id and i.is_active where d.is_active limit 1",
  );
  const args = [dept.institution_id, dept.id, [dept.course]];
  const call = (extra) =>
    `select public.complete_onboarding(
       p_full_name => 'New Student', p_institution_id => $1, p_department_id => $2,
       p_study_year => 1::smallint, p_semester => 1::smallint, p_track => 'day',
       p_hobbies => array['a','b','c'], p_study_times => array['morning'],
       p_learning_styles => array['summaries','exercises','group'], p_course_ids => $3${extra})`;

  await db.asUser(NEW_USER, (tx) =>
    tx.expectError(call(", p_phone => '12'"), args, "INVALID_ARGUMENT"),
  );
  await rpc(
    db,
    NEW_USER,
    call(", p_phone => '0501234567', p_marketing => true, p_terms_version => 'v-test'"),
    args,
  );
  const p = await profile(db, NEW_USER);
  assert.equal(p.phone, "0501234567");
  assert.equal(p.terms_version, "v-test");
  assert.ok(p.terms_accepted_at);
  assert.ok(p.marketing_consent_at);

  await rpc(db, NEW_USER, "select public.set_marketing_consent(false)");
  assert.equal((await profile(db, NEW_USER)).marketing_consent_at, null);

  await db.asUser(U.a1, async (tx) => {
    const other = await tx.query("select phone from public.profiles where id = $1", [NEW_USER]);
    assert.equal(other.rows.length, 0);
    await tx.expectError("select phone from public.public_profiles", "phone");
  });
});

test("old onboarding call (without the new arguments) still works", async (t) => {
  const db = await fresh(t);
  await newUser(db);
  const dept = await db.one(
    "select d.id, d.institution_id, c.id course from public.departments d join public.courses c on c.institution_id = d.institution_id and c.is_active join public.institutions i on i.id = d.institution_id and i.is_active where d.is_active limit 1",
  );
  await rpc(
    db,
    NEW_USER,
    `select public.complete_onboarding('New Student', $1, $2, 1::smallint, 1::smallint, 'day',
       array['a','b','c'], array['morning'], array['summaries','exercises','group'], $3)`,
    [dept.institution_id, dept.id, [dept.course]],
  );
  assert.equal((await profile(db, NEW_USER)).terms_accepted_at, null);
});

test("purge blanks only messages deleted more than 30 days ago; service role only", async (t) => {
  const db = await fresh(t);
  await db.query(
    "update public.messages set deleted_at = now() - interval '31 days' where id = $1",
    [MSG.r1_a1],
  );
  await db.query("update public.messages set deleted_at = now() where id = $1", [MSG.r1_a2]);
  await db.asUser(U.a1, (tx) =>
    tx.expectError("select public.purge_deleted_messages()", "permission"),
  );
  await db.asService((tx) => tx.query("select public.purge_deleted_messages()"), commit);
  const content = async (id) =>
    (await db.one("select content from public.messages where id = $1", [id])).content;
  assert.equal(await content(MSG.r1_a1), "");
  assert.notEqual(await content(MSG.r1_a2), "");
});

test("a lead's marketing consent is stored only when ticked", async (t) => {
  const db = await fresh(t);
  await db.asService(async (tx) => {
    await tx.query(
      "select public.submit_early_access_lead('Aa', 'a@x.com', '0501234567', 'v1', p_marketing => true)",
    );
    await tx.query("select public.submit_early_access_lead('Bb', 'b@x.com', '0501234567', 'v1')");
  }, commit);
  const rows = await db.query(
    "select email, marketing_consent_at is not null ok from public.early_access_leads order by email",
  );
  assert.deepEqual(
    rows.rows.map((r) => r.ok),
    [true, false],
  );
});

// Signups closed: a Google sign-in creates an account that is removed at once
// (app/auth/callback). That must not take the person's early-access lead.
test("removing a never-onboarded account keeps the early-access lead", async (t) => {
  const db = await fresh(t);
  await newUser(db);
  await db.query(
    "insert into public.early_access_leads (full_name, email, phone, consent_text) values ('New', 'f1@stugether.test', '0501234567', 'v1')",
  );
  await db.query("delete from auth.users where id = $1", [NEW_USER]);
  assert.equal(await n(db, "public.early_access_leads", []), 1);
});
