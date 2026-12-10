// supabase/tests/early_access_leads.test.mjs
// 20261209000001_early_access_leads.sql — the early-access leads (name, email,
// phone + consent) and the leads dashboard RPC (CR 09.12.2026, SPEC §4.1).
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

const SUBMIT = "select public.submit_early_access_lead($1, $2, $3, $4, $5, $6, $7, $8) as r";
const LEADS = "select public.early_access_leads($1) as r";
const CONSENT = "2026-12-09";

const submit = (db, args) =>
  db.asService(
    (tx) =>
      tx.one(SUBMIT, [
        args.name ?? "נועה כהן",
        args.email ?? "noa@example.com",
        args.phone ?? "050-123 4567",
        args.consent ?? CONSENT,
        args.form ?? "hero",
        args.source === undefined ? "qr" : args.source,
        args.visitor ?? "v-1",
        args.device ?? "mobile",
      ]),
    { commit: true },
  );

test("submit_early_access_lead: stores a lead with the phone and email normalised", async () => {
  const db = await base.fork();
  try {
    const r = await submit(db, { name: "  נועה   כהן ", email: " Noa@Example.COM ", source: "QR" });
    assert.equal(r.r, "new");
    const row = await db.one("select * from public.early_access_leads");
    assert.equal(row.full_name, "נועה כהן", "spaces collapsed");
    assert.equal(row.email, "noa@example.com", "lower-cased");
    assert.equal(row.phone, "0501234567", "spaces and dashes dropped");
    assert.equal(row.source, "qr");
    assert.equal(row.form, "hero");
    assert.equal(row.device, "mobile");
    assert.equal(row.consent_text, CONSENT);
    assert.ok(row.consent_at);

    await submit(db, { email: "intl@example.com", phone: "+972 (50) 123-4567" });
    const intl = await db.one("select phone from public.early_access_leads where email = $1", [
      "intl@example.com",
    ]);
    assert.equal(intl.phone, "+972501234567");
  } finally {
    await db.close();
  }
});

test("submit_early_access_lead: the same email is 'existing' and changes nothing", async () => {
  const db = await base.fork();
  try {
    assert.equal((await submit(db, {})).r, "new");
    const again = await submit(db, {
      name: "Someone Else",
      email: "NOA@example.com",
      phone: "0529999999",
    });
    assert.equal(again.r, "existing");
    const rows = (await db.query("select * from public.early_access_leads")).rows;
    assert.equal(rows.length, 1);
    assert.equal(rows[0].full_name, "נועה כהן", "the first submission stays");
    assert.equal(rows[0].phone, "0501234567");
  } finally {
    await db.close();
  }
});

test("submit_early_access_lead: invalid input is refused", async () => {
  const db = await base.fork();
  try {
    const bad = [
      { name: "א" },
      { name: "x".repeat(121) },
      { name: "=cmd|' /C calc'!A0" },
      { name: "+972" },
      { name: "<b>bold</b>" },
      { email: "not-an-email" },
      { email: "=sum@example.com" },
      { email: "a@b" },
      { phone: "12345" },
      { phone: "05012345678901234" },
      { phone: "050-ABC-4567" },
      { consent: "" },
    ];
    for (const args of bad) {
      await db.asService((tx) =>
        tx.expectError(
          SUBMIT,
          [
            args.name ?? "נועה כהן",
            args.email ?? "noa@example.com",
            args.phone ?? "0501234567",
            args.consent ?? CONSENT,
            "hero",
            null,
            null,
            null,
          ],
          "INVALID_ARGUMENT",
        ),
      );
    }
    assert.equal((await db.one("select count(*)::int n from public.early_access_leads")).n, 0);
  } finally {
    await db.close();
  }
});

test("early_access_leads: only service_role can write or read", async () => {
  const db = await base.fork();
  try {
    await submit(db, {});
    const args = ["נועה כהן", "x@example.com", "0501234567", CONSENT, null, null, null, null];
    await db.asAnon(async (tx) => {
      await tx.expectError("select * from public.early_access_leads", "permission denied");
      await tx.expectError(SUBMIT, args, "permission denied");
      await tx.expectError(LEADS, [null], "permission denied");
      await tx.expectError(
        "insert into public.early_access_leads (full_name, email, phone, consent_text) values ('aa','a@b.co','0501234567','x')",
        "permission denied",
      );
    });
    await db.asUser(U.a1, async (tx) => {
      await tx.expectError("select * from public.early_access_leads", "permission denied");
      await tx.expectError(SUBMIT, args, "permission denied");
      await tx.expectError(LEADS, [null], "permission denied");
    });
  } finally {
    await db.close();
  }
});

test("submit_early_access_lead: 5 new leads per visitor per hour, then RATE_LIMITED", async () => {
  const db = await base.fork();
  try {
    for (let i = 0; i < 5; i++) {
      assert.equal((await submit(db, { email: `p${i}@example.com`, visitor: "v-spam" })).r, "new");
    }
    await db.asService((tx) =>
      tx.expectError(
        SUBMIT,
        ["נועה כהן", "p5@example.com", "0501234567", CONSENT, null, null, "v-spam", null],
        "RATE_LIMITED",
      ),
    );
    // Another visitor is not affected.
    assert.equal((await submit(db, { email: "other@example.com", visitor: "v-other" })).r, "new");
    // An hour later the visitor can submit again.
    await db.query(
      "update public.early_access_leads set created_at = now() - interval '2 hours' where visitor_id = 'v-spam'",
    );
    assert.equal((await submit(db, { email: "p5@example.com", visitor: "v-spam" })).r, "new");
  } finally {
    await db.close();
  }
});

test("early_access_leads: totals, daily, sources, forms and the list", async () => {
  const db = await base.fork();
  try {
    await submit(db, {
      email: "a@example.com",
      name: "Aaa",
      source: "qr",
      form: "hero",
      visitor: "1",
    });
    await submit(db, {
      email: "b@example.com",
      name: "Bbb",
      source: "qr",
      form: "dialog",
      visitor: "2",
    });
    await submit(db, {
      email: "c@example.com",
      name: "Ccc",
      source: "instagram",
      form: "hero",
      visitor: "3",
    });
    await submit(db, {
      email: "d@example.com",
      name: "Ddd",
      source: null,
      form: "hero",
      visitor: "4",
    });
    // One lead from three days ago, one from two months ago.
    await db.query(
      "update public.early_access_leads set created_at = now() - interval '3 days' where email = 'c@example.com'",
    );
    await db.query(
      "update public.early_access_leads set created_at = now() - interval '60 days' where email = 'd@example.com'",
    );

    const week = (await db.asService((tx) => tx.one(LEADS, [7]))).r;
    assert.equal(week.total, 4);
    assert.equal(week.in_range, 3);
    assert.equal(week.daily.length, 7, "zero-filled");
    assert.equal(
      week.daily.reduce((n, d) => n + d.leads, 0),
      3,
    );
    assert.equal(week.daily.at(-1).leads, 2, "today");
    assert.deepEqual(
      week.sources.map((s) => [s.source, s.leads]),
      [
        ["qr", 2],
        ["instagram", 1],
      ],
    );
    assert.deepEqual(
      week.forms.map((f) => [f.form, f.leads]),
      [
        ["hero", 2],
        ["dialog", 1],
      ],
    );
    assert.equal(week.leads.length, 3);
    assert.deepEqual(
      week.leads.map((l) => l.email),
      ["b@example.com", "a@example.com", "c@example.com"],
      "newest first",
    );
    assert.deepEqual(Object.keys(week.leads[0]).sort(), [
      "consent_at",
      "created_at",
      "device",
      "email",
      "form",
      "full_name",
      "phone",
      "source",
    ]);

    const all = (await db.asService((tx) => tx.one(LEADS, [null]))).r;
    assert.equal(all.in_range, 4);
    assert.equal(all.leads.length, 4);
    assert.equal(all.sources.find((s) => s.source === "")?.leads, 1, "no source");
  } finally {
    await db.close();
  }
});

test("early_access_leads: nothing yet", async () => {
  const db = await base.fork();
  try {
    const empty = (await db.asService((tx) => tx.one(LEADS, [30]))).r;
    assert.equal(empty.total, 0);
    assert.equal(empty.in_range, 0);
    assert.equal(empty.daily.length, 30);
    assert.deepEqual(empty.leads, []);
    assert.deepEqual(empty.sources, []);
  } finally {
    await db.close();
  }
});

test("track_early_access_event accepts the lead events", async () => {
  const db = await base.fork();
  try {
    for (const [event, detail] of [
      ["lead_start", "hero"],
      ["lead_ok", "new"],
      ["lead_error", "invalid_phone"],
    ]) {
      await db.asAnon(
        (tx) => tx.query("select public.track_early_access_event($1, $2, 'v-1')", [event, detail]),
        {
          commit: true,
        },
      );
    }
    const rows = (
      await db.query("select event, detail from public.early_access_events order by id")
    ).rows;
    assert.deepEqual(
      rows.map((r) => `${r.event}:${r.detail}`),
      ["lead_start:hero", "lead_ok:new", "lead_error:invalid_phone"],
    );
    await db.asAnon((tx) =>
      tx.expectError("select public.track_early_access_event('lead_hacked')", "INVALID_ARGUMENT"),
    );
  } finally {
    await db.close();
  }
});
