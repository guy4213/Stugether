// supabase/tests/signup_attribution.test.mjs
// 20261230000001_signup_attribution.sql — the ad source of a new account and
// the one-time Meta Pixel conversion claim (CR 30.12.2026).
import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import { createDb } from "./db.mjs";
import { U } from "./fixtures.mjs";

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
const CLAIM = "select public.claim_signup_conversion($1::jsonb) as r";
const claim = async (db, user, attribution) =>
  (await db.asUser(user, (tx) => tx.one(CLAIM, [JSON.stringify(attribution)]), commit)).r;
const profile = (db, id) => db.one("select * from public.profiles where id = $1", [id]);

const NEW_USER = "00000000-0000-0000-0000-0000000000f2";
async function newUser(db, id = NEW_USER) {
  await db.query("insert into auth.users (id, email, raw_user_meta_data) values ($1, $2, $3)", [
    id,
    `${id.slice(-2)}@stugether.test`,
    JSON.stringify({ full_name: "New Student" }),
  ]);
}

test("a new account is claimed once, with its ad source", async (t) => {
  const db = await fresh(t);
  await newUser(db);
  assert.equal((await profile(db, NEW_USER)).signup_conversion_at, null);

  const first = await claim(db, NEW_USER, {
    utm_source: " facebook ",
    utm_medium: "paid",
    utm_campaign: "launch\u0007-dec",
    utm_content: "video-1",
    utm_term: "study",
    fbclid: "IwAR0abc",
    landing_at: new Date(Date.now() - 60_000).toISOString(),
    role: "super_admin",
  });
  assert.equal(first, true);

  const p = await profile(db, NEW_USER);
  assert.ok(p.signup_conversion_at);
  assert.equal(p.utm_source, "facebook", "trimmed");
  assert.equal(p.utm_campaign, "launch-dec", "control characters dropped");
  assert.equal(p.utm_medium, "paid");
  assert.equal(p.utm_content, "video-1");
  assert.equal(p.utm_term, "study");
  assert.equal(p.fbclid, "IwAR0abc");
  assert.ok(p.landing_at);
  assert.equal(p.role, "student", "unknown keys are ignored");

  assert.equal(await claim(db, NEW_USER, { utm_source: "other" }), false, "never twice");
  assert.equal((await profile(db, NEW_USER)).utm_source, "facebook", "first source kept");
});

test("bad input is ignored, not an error", async (t) => {
  const db = await fresh(t);
  await newUser(db);
  assert.equal(
    await claim(db, NEW_USER, {
      utm_source: "x".repeat(300),
      landing_at: "not a date",
    }),
    true,
  );
  const p = await profile(db, NEW_USER);
  assert.equal(p.utm_source.length, 200);
  assert.equal(p.landing_at, null);

  const other = "00000000-0000-0000-0000-0000000000f3";
  await newUser(db, other);
  assert.equal(
    (
      await db.asUser(
        other,
        (tx) => tx.one("select public.claim_signup_conversion(null) as r"),
        commit,
      )
    ).r,
    true,
  );
  assert.equal(await claim(db, "00000000-0000-0000-0000-0000000000f3", {}), false);
});

test("an account already claimed never fires again", async (t) => {
  const db = await fresh(t);
  await db.query("update public.profiles set signup_conversion_at = created_at where id = $1", [
    U.a1,
  ]);
  assert.equal(await claim(db, U.a1, { utm_source: "facebook" }), false);
  assert.equal((await profile(db, U.a1)).utm_source, null);
});

test("anon cannot claim, a student cannot write the columns directly", async (t) => {
  const db = await fresh(t);
  await newUser(db);
  await db.asAnon((tx) => tx.expectError(CLAIM, ["{}"], "permission denied"));
  await db.asUser(NEW_USER, async (tx) => {
    await tx.expectError(
      "update public.profiles set utm_source = 'x' where id = $1",
      [NEW_USER],
      "PROFILE_PRIVILEGED_COLUMN",
    );
    await tx.expectError(
      "update public.profiles set signup_conversion_at = now() where id = $1",
      [NEW_USER],
      "PROFILE_PRIVILEGED_COLUMN",
    );
  });
});

test("the ad source is not public and is cleared with the account", async (t) => {
  const db = await fresh(t);
  await newUser(db);
  await claim(db, NEW_USER, { utm_source: "facebook", fbclid: "abc" });

  const cols = await db.query(
    `select column_name from information_schema.columns
      where table_schema = 'public' and table_name = 'public_profiles'
        and column_name in ('utm_source', 'fbclid', 'signup_conversion_at')`,
  );
  assert.equal(cols.rows.length, 0, "not in public_profiles");

  await db.query("update public.profiles set deleted_at = now() where id = $1", [NEW_USER]);
  const p = await profile(db, NEW_USER);
  assert.equal(p.utm_source, null);
  assert.equal(p.fbclid, null);
});
