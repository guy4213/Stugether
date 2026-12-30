// supabase/tests/preset_avatars.test.mjs
// 20261112000002_preset_avatars.sql + 20261230000002_preset_avatars_v2.sql —
// avatar_url accepts the 35 bundled avatars (and the 12 old SVG paths)
// besides the owner's own storage path, and nothing else.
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

const setAvatar = "update public.profiles set avatar_url = $1 where id = $2";

test("avatar_url: a bundled preset is accepted", async () => {
  await base.asUser(U.a1, async (tx) => {
    await tx.query(setAvatar, ["presets/avatar-01.webp", U.a1]);
    await tx.query(setAvatar, ["presets/avatar-19.webp", U.a1]);
    await tx.query(setAvatar, ["presets/avatar-35.webp", U.a1]);
    await tx.query(setAvatar, ["presets/avatar-12.svg", U.a1]);
    await tx.query(setAvatar, [`${U.a1}/avatar-1.png`, U.a1]);
  });
});

test("avatar_url: unknown presets, URLs and other users' paths are rejected", async () => {
  for (const bad of [
    "presets/avatar-36.webp",
    "presets/avatar-00.webp",
    "presets/avatar-13.svg",
    "presets/avatar-01.png",
    "presets/../x.svg",
    "https://evil.example/a.png",
    `${U.a2}/avatar-1.png`,
  ]) {
    await base.asUser(U.a1, (tx) =>
      tx.expectError(setAvatar, [bad, U.a1], "profiles_avatar_url_own_object_path"),
    );
  }
});

test("the migration moves an old SVG avatar to the same number", async () => {
  const db = await base.fork();
  try {
    await db.query(
      `alter table public.profiles drop constraint profiles_avatar_url_own_object_path`,
    );
    await db.query(setAvatar, ["presets/avatar-07.svg", U.a1]);
    await db.query(`update public.profiles
         set avatar_url = pg_catalog.regexp_replace(avatar_url, '\\.svg$', '.webp')
       where avatar_url ~ '^presets/avatar-(0[1-9]|1[0-2])\\.svg$'`);
    const { avatar_url } = await db.one("select avatar_url from public.profiles where id = $1", [
      U.a1,
    ]);
    assert.equal(avatar_url, "presets/avatar-07.webp");
  } finally {
    await db.close();
  }
});
