// supabase/tests/early_access.test.mjs
// 20261207000001_early_access_tracking.sql — early-access funnel events,
// registrants and the stats dashboard RPC (CR 07.12.2026, SPEC §4.1).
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

const TRACK = "select public.track_early_access_event($1, $2, $3, $4, $5, $6)";
const RECORD = "select public.record_early_access_signup($1, $2, $3) as r";
const STATS = "select public.early_access_stats($1) as r";

async function newUser(db, id, email, meta = {}, createdAt = "now()") {
  await db.query(
    `insert into auth.users (id, email, raw_user_meta_data, created_at)
     values ($1, $2, $3::jsonb, ${createdAt})`,
    [id, email, JSON.stringify(meta)],
  );
}

test("track_early_access_event: anon can write, nobody can read the tables", async () => {
  const db = await base.fork();
  try {
    await db.asAnon(
      (tx) => tx.query(TRACK, ["landing_view", null, "v-1", "QR", "mobile", "l.instagram.com"]),
      { commit: true },
    );
    const row = await db.one("select * from public.early_access_events");
    assert.equal(row.event, "landing_view");
    assert.equal(row.source, "qr", "lower-cased");
    assert.equal(row.device, "mobile");
    assert.equal(row.referrer, "l.instagram.com");

    await db.asAnon(async (tx) => {
      await tx.expectError("select * from public.early_access_events", "permission denied");
      await tx.expectError("select * from public.early_access_signups", "permission denied");
      await tx.expectError(STATS, [null], "permission denied");
    });
    await db.asUser(U.a1, async (tx) => {
      await tx.expectError("select * from public.early_access_events", "permission denied");
      await tx.expectError(
        "insert into public.early_access_events (event) values ('landing_view')",
        "permission denied",
      );
      await tx.expectError(STATS, [null], "permission denied");
    });
  } finally {
    await db.close();
  }
});

test("track_early_access_event: unknown events fail, free text is reduced to a token", async () => {
  await base.asAnon(async (tx) => {
    await tx.expectError(TRACK, ["page_view", null, null, null, null, null], "INVALID_ARGUMENT");
    await tx.expectError(TRACK, [null, null, null, null, null, null], "INVALID_ARGUMENT");
  });

  const db = await base.fork();
  try {
    await db.asAnon(
      (tx) =>
        tx.query(TRACK, [
          "landing_cta",
          "Final <script>",
          "x".repeat(200),
          "קמפוס QR Campus!",
          "watch",
          "",
        ]),
      { commit: true },
    );
    const row = await db.one("select * from public.early_access_events");
    assert.equal(row.detail, "finalscript");
    assert.equal(row.visitor_id.length, 64);
    assert.equal(row.source, "qrcampus");
    assert.equal(row.device, null, "unknown device dropped");
    assert.equal(row.referrer, null, "empty becomes null");
  } finally {
    await db.close();
  }
});

test("track_early_access_event: at most 60 events per visitor per 10 minutes", async () => {
  const db = await base.fork();
  try {
    await db.asAnon(
      async (tx) => {
        for (let i = 0; i < 65; i++)
          await tx.query(TRACK, ["landing_scroll", "25", "busy", null, null, null]);
        await tx.query(TRACK, ["landing_view", null, "calm", null, null, null]);
      },
      { commit: true },
    );
    const { rows } = await db.query(
      "select visitor_id, count(*)::int as n from public.early_access_events group by 1 order by 1",
    );
    assert.deepEqual(rows, [
      { visitor_id: "busy", n: 60 },
      { visitor_id: "calm", n: 1 },
    ]);
  } finally {
    await db.close();
  }
});

test("email signup: the auth.users trigger records early-access accounts only", async () => {
  const db = await base.fork();
  try {
    await newUser(db, "00000000-0000-0000-00ea-000000000001", "early@example.com", {
      early_access: true,
      early_access_source: "qr",
      early_access_visitor: "v-1",
    });
    await newUser(db, "00000000-0000-0000-00ea-000000000002", "plain@example.com", {});
    // Junk metadata never blocks the signup.
    await newUser(db, "00000000-0000-0000-00ea-000000000003", "odd@example.com", {
      early_access: true,
      early_access_source: { nested: true },
      early_access_visitor: 42,
    });

    const { rows } = await db.query(
      "select user_id, method, source, visitor_id, existing_account from public.early_access_signups order by user_id",
    );
    assert.equal(rows.length, 2);
    assert.deepEqual(rows[0], {
      user_id: "00000000-0000-0000-00ea-000000000001",
      method: "email",
      source: "qr",
      visitor_id: "v-1",
      existing_account: false,
    });
    assert.equal(rows[1].user_id, "00000000-0000-0000-00ea-000000000003");
    assert.equal(rows[1].source, "nestedtrue");
    assert.equal(rows[1].visitor_id, "42");
    const profile = await db.one("select id from public.profiles where id = $1", [
      "00000000-0000-0000-00ea-000000000003",
    ]);
    assert.ok(profile, "handle_new_user still ran");
  } finally {
    await db.close();
  }
});

test("record_early_access_signup: new / existing / already, signed-in callers only", async () => {
  const db = await base.fork();
  try {
    const fresh = "00000000-0000-0000-00ea-000000000010";
    await newUser(db, fresh, "fresh@example.com");

    await db.asAnon(async (tx) => {
      await tx.expectError(RECORD, ["google", "qr", "v-2"], "permission denied");
    });
    await db.asUser(fresh, async (tx) => {
      await tx.expectError(RECORD, ["facebook", null, null], "INVALID_ARGUMENT");
    });

    const first = await db.asUser(fresh, (tx) => tx.one(RECORD, ["google", "qr", "v-2"]), {
      commit: true,
    });
    assert.equal(first.r, "new");
    const again = await db.asUser(fresh, (tx) => tx.one(RECORD, ["google", "other", "v-3"]), {
      commit: true,
    });
    assert.equal(again.r, "already");
    const row = await db.one("select * from public.early_access_signups where user_id = $1", [
      fresh,
    ]);
    assert.equal(row.source, "qr", "the first record stays");

    // Seed users were created long ago: signing in from the landing page is
    // recorded, flagged as an existing account.
    const old = await db.asUser(U.a1, (tx) => tx.one(RECORD, ["google", null, null]), {
      commit: true,
    });
    assert.equal(old.r, "existing");
  } finally {
    await db.close();
  }
});

test("early_access_stats: funnel, daily, sources and registrants", async () => {
  const db = await base.fork();
  try {
    const track = (...args) => db.query(TRACK, args);
    // Visitor A (QR, mobile): the whole way, signs up by email.
    await track("landing_view", null, "va", "qr", "mobile", null);
    await track("landing_view", null, "va", "qr", "mobile", null); // reload
    await track("landing_scroll", "50", "va", "qr", "mobile", null);
    await track("landing_scroll", "100", "va", "qr", "mobile", null);
    await track("landing_cta", "final", "va", "qr", "mobile", null);
    await track("signup_view", null, "va", "qr", "mobile", null);
    await track("signup_error", "terms", "va", "qr", "mobile", null);
    await track("signup_ok", "confirm_email", "va", "qr", "mobile", null);
    // Visitor B (no source, desktop, from Instagram): leaves after scrolling.
    await track("landing_view", null, "vb", null, "desktop", "l.instagram.com");
    await track("landing_scroll", "25", "vb", null, "desktop", null);
    // Visitor C (QR): clicks through, Google fails.
    await track("landing_view", null, "vc", "qr", "mobile", null);
    await track("landing_cta", "hero", "vc", "qr", "mobile", null);
    await track("landing_cta", "final", "vc", "qr", "mobile", null);
    await track("signup_view", null, "vc", "qr", "mobile", null);
    await track("google_click", null, "vc", "qr", "mobile", null);
    await track("google_error", "access_denied", "vc", "qr", "mobile", null);

    await newUser(db, "00000000-0000-0000-00ea-000000000020", "va@example.com", {
      early_access: true,
      early_access_source: "qr",
      early_access_visitor: "va",
    });
    await db.query(
      "update auth.users set email_confirmed_at = now() where id = '00000000-0000-0000-00ea-000000000020'",
    );
    await db.asUser(U.a2, (tx) => tx.query(RECORD, ["google", null, null]), { commit: true });

    const stats = await db.asService((tx) => tx.one(STATS, [7]).then((row) => row.r));

    assert.equal(stats.daily.length, 7);
    assert.deepEqual(stats.funnel, {
      views: 4,
      visitors: 3,
      scrolled_half: 1,
      reached_end: 1,
      cta: 2,
      signup_page: 2,
      attempted: 2,
      failed: 2,
      signups: 1,
      existing: 1,
      confirmed: 1,
      onboarded: 0,
    });

    const today = stats.daily.at(-1);
    assert.equal(today.views, 4);
    assert.equal(today.visitors, 3);
    assert.equal(today.cta, 2);
    assert.equal(today.signups, 1);
    assert.equal(today.errors, 2);
    assert.equal(
      stats.daily.reduce((s, d) => s + d.views, 0),
      4,
      "earlier days are zero-filled",
    );

    assert.deepEqual(
      stats.sources.map((s) => [s.source, s.visitors, s.cta, s.signups]),
      [
        ["qr", 2, 2, 1],
        ["", 1, 0, 0],
      ],
    );
    assert.deepEqual(
      stats.devices.map((d) => [d.device, d.visitors]),
      [
        ["mobile", 2],
        ["desktop", 1],
      ],
    );
    assert.deepEqual(stats.referrers, [{ referrer: "l.instagram.com", views: 1 }]);
    assert.equal(stats.hours.length, 24);
    assert.equal(
      stats.hours.reduce((s, h) => s + h.views, 0),
      4,
    );
    const cta = stats.events.filter((e) => e.event === "landing_cta");
    assert.deepEqual(
      cta.map((e) => [e.detail, e.total]),
      [
        ["final", 2],
        ["hero", 1],
      ],
    );

    assert.equal(stats.signups.length, 2);
    const byEmail = Object.fromEntries(stats.signups.map((s) => [s.email, s]));
    assert.equal(byEmail["va@example.com"].method, "email");
    assert.equal(byEmail["va@example.com"].source, "qr");
    assert.ok(byEmail["va@example.com"].email_confirmed_at);
    assert.equal(byEmail["va@example.com"].existing_account, false);
    const a2 = stats.signups.find((s) => s.method === "google");
    assert.equal(a2.existing_account, true);

    const all = await db.asService((tx) => tx.one(STATS, [null]).then((row) => row.r));
    assert.equal(all.daily.length, 1, "all time starts at the first event");
    assert.equal(all.funnel.visitors, 3);
  } finally {
    await db.close();
  }
});

test("early_access_stats: an empty period still returns every section", async () => {
  const stats = await base.asService((tx) => tx.one(STATS, [null]).then((row) => row.r));
  assert.equal(stats.daily.length, 1);
  assert.equal(stats.funnel.visitors, 0);
  assert.deepEqual(stats.events, []);
  assert.deepEqual(stats.sources, []);
  assert.deepEqual(stats.signups, []);
  assert.equal(stats.hours.length, 24);
});

test("deleting an account removes its early-access record", async () => {
  const db = await base.fork();
  try {
    const id = "00000000-0000-0000-00ea-000000000030";
    await newUser(db, id, "gone@example.com", { early_access: true });
    assert.ok(await db.one("select 1 from public.early_access_signups where user_id = $1", [id]));
    await db.query("delete from auth.users where id = $1", [id]);
    assert.equal(
      await db.one("select 1 from public.early_access_signups where user_id = $1", [id]),
      undefined,
    );
  } finally {
    await db.close();
  }
});
