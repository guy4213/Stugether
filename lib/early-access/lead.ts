import { z } from "zod";

// The early-access lead form (name, email, phone + the consent box), posted by
// the landing page to POST /api/early-access/lead. The checks here are the
// route's; submit_early_access_lead repeats them in the database.

// What the consent box said. Bump it when the wording or the documents it
// stands for change (the lawyer's terms and privacy policy are still to come).
export const LEAD_CONSENT_VERSION = "landing-2026-12-09";

export const LEAD_FORMS = ["hero", "dialog"] as const;

export type LeadErrorCode =
  | "invalid_name"
  | "invalid_email"
  | "invalid_phone"
  | "consent"
  | "invalid";

export interface Lead {
  name: string;
  email: string;
  phone: string;
  form: (typeof LEAD_FORMS)[number] | null;
  source: string | null;
  visitor: string | null;
  /** The separate, optional marketing box. */
  marketing: boolean;
}

// Loose on shape, strict below: every field is optional here so that a missing
// one gets its own error code.
const payloadSchema = z.object({
  name: z.string().max(400).nullish(),
  email: z.string().max(400).nullish(),
  phone: z.string().max(100).nullish(),
  consent: z.unknown(),
  marketing: z.unknown(),
  form: z.string().max(20).nullish(),
  visitor: z.string().max(100).nullish(),
  source: z.string().max(100).nullish(),
  // A field people never see: a bot that fills every input fills this too.
  hp: z.string().max(400).nullish(),
});

const EMAIL = /^[a-z0-9][a-z0-9._%+-]*@[a-z0-9.-]+\.[a-z]{2,}$/;
const PHONE = /^\+?[0-9]{9,15}$/;

export function normalizeName(value: string): string {
  return value.replace(/\s+/g, " ").trim();
}

export function normalizeEmail(value: string): string {
  return value.trim().toLowerCase();
}

export function isValidPhone(normalized: string): boolean {
  return PHONE.test(normalized);
}

// "050-123 4567", "(050) 1234567" and "+972 50 123 4567" are all fine.
export function normalizePhone(value: string): string {
  return value.trim().replace(/[\s().-]/g, "");
}

export type ParsedLead =
  | { ok: true; lead: Lead }
  | { ok: false; code: LeadErrorCode }
  // The honeypot was filled: answer as if it worked, store nothing.
  | { ok: false; code: "bot" };

export function parseLead(json: unknown): ParsedLead {
  const parsed = payloadSchema.safeParse(json);
  if (!parsed.success) return { ok: false, code: "invalid" };
  const p = parsed.data;

  if (p.hp && p.hp.trim() !== "") return { ok: false, code: "bot" };

  const name = normalizeName(p.name ?? "");
  // A name starting with = + - @ would run as a formula when the leads are
  // opened in a spreadsheet; no real name does.
  if (name.length < 2 || name.length > 120 || /^[=+@-]/.test(name) || /[<>\u0000-\u001f]/.test(name)) {
    return { ok: false, code: "invalid_name" };
  }
  const email = normalizeEmail(p.email ?? "");
  if (email.length > 254 || !EMAIL.test(email)) return { ok: false, code: "invalid_email" };
  const phone = normalizePhone(p.phone ?? "");
  if (!PHONE.test(phone)) return { ok: false, code: "invalid_phone" };
  if (p.consent !== true) return { ok: false, code: "consent" };

  const form = LEAD_FORMS.find((f) => f === p.form) ?? null;
  return {
    ok: true,
    lead: {
      name,
      email,
      phone,
      form,
      source: p.source ?? null,
      visitor: p.visitor ?? null,
      marketing: p.marketing === true,
    },
  };
}
