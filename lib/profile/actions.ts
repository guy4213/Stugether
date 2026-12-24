"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { updateOwnProfile } from "@/lib/repositories/profiles";
import { getCurrentUser } from "@/lib/auth/session";
import { ISRAELI_CITIES } from "@/lib/constants/cities";
import { PRESET_AVATAR_COUNT, presetAvatarPath } from "@/lib/avatars/presets";
import {
  HOBBIES,
  LEARNING_STYLES,
  MAX_HOBBIES,
  MAX_LEARNING_STYLES,
  STUDY_TIMES,
  STUDY_TRACKS,
} from "@/lib/constants/profile-options";
import { isValidPhone, normalizePhone } from "@/lib/early-access/lead";

const CITY_VALUES = [...ISRAELI_CITIES] as [string, ...string[]];

// z.guid(), not z.uuid(): zod 4's uuid() enforces RFC version/variant bits,
// which the fixed seed IDs (00000000-0000-0000-0001-...) don't have — every
// profile save against demo data failed validation silently.
const optionalId = z.guid().optional().or(z.literal(""));

const emptyToUndefined = (v: unknown) => (v === "" || v == null ? undefined : v);
// Chip groups post one comma-separated hidden field.
const csvToArray = (v: unknown) => (typeof v === "string" && v ? [...new Set(v.split(","))] : []);

const ProfileSchema = z.object({
  fullName: z.string().trim().min(1, "יש להזין שם מלא").max(120),
  bio: z.string().max(1000).optional().or(z.literal("")),
  institutionId: optionalId,
  departmentId: optionalId,
  city: z.enum(CITY_VALUES).optional().or(z.literal("")),
  // Empty clears it (students who joined before the field existed).
  phone: z
    .string()
    .max(40)
    .transform(normalizePhone)
    .refine((v) => v === "" || isValidPhone(v), "מספר הטלפון לא תקין, לדוגמה 050-1234567")
    .optional(),
  // An unset <Select> posts "" — treat as "not chosen", not as 0.
  studyYear: z.preprocess(
    (v) => (v === "" || v == null ? undefined : v),
    z.coerce.number().int().min(1).max(10).optional(),
  ),
  track: z.preprocess(emptyToUndefined, z.enum(STUDY_TRACKS).optional()),
  semester: z.preprocess(emptyToUndefined, z.coerce.number().int().min(1).max(3).optional()),
  hobbies: z.preprocess(csvToArray, z.array(z.enum(HOBBIES)).max(MAX_HOBBIES)),
  studyTimes: z.preprocess(csvToArray, z.array(z.enum(STUDY_TIMES))),
  learningStyles: z.preprocess(
    csvToArray,
    z.array(z.enum(LEARNING_STYLES)).max(MAX_LEARNING_STYLES),
  ),
});

export type ProfileFormState = {
  ok: boolean;
  error?: string;
  fieldErrors?: Record<string, string[]>;
};

export async function updateProfile(
  _prevState: ProfileFormState,
  formData: FormData,
): Promise<ProfileFormState> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "יש להתחבר מחדש" };

  const parsed = ProfileSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return {
      ok: false,
      error: "חלק מהשדות אינם תקינים",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const supabase = await createClient();
  try {
    await updateOwnProfile(supabase, user.id, {
      fullName: parsed.data.fullName,
      bio: parsed.data.bio || null,
      institutionId: parsed.data.institutionId || null,
      departmentId: parsed.data.departmentId || null,
      city: parsed.data.city || null,
      studyYear: parsed.data.studyYear ?? null,
      track: parsed.data.track ?? null,
      semester: parsed.data.semester ?? null,
      hobbies: parsed.data.hobbies,
      studyTimes: parsed.data.studyTimes,
      learningStyles: parsed.data.learningStyles,
      phone: parsed.data.phone === undefined ? undefined : parsed.data.phone || null,
    });
  } catch {
    return { ok: false, error: "שמירת הפרופיל נכשלה. נסו שוב" };
  }

  revalidatePath("/", "layout");
  return { ok: true };
}

export async function updateAvatarPath(avatarPath: string): Promise<ProfileFormState> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "יש להתחבר מחדש" };

  const supabase = await createClient();
  try {
    await updateOwnProfile(supabase, user.id, { avatarPath });
  } catch {
    return { ok: false, error: "עדכון התמונה נכשל" };
  }

  // Layout-level: the sidebar shows the avatar and name on every page.
  revalidatePath("/", "layout");
  return { ok: true };
}

// "מתביישים? אפשר גם אווטאר": one of the ready-made avatars instead of a photo
// (client QA 11.2026). Only the 12 bundled paths are accepted — the DB CHECK
// (20261112000002_preset_avatars.sql) enforces the same.
export async function choosePresetAvatar(n: number): Promise<ProfileFormState> {
  if (!Number.isInteger(n) || n < 1 || n > PRESET_AVATAR_COUNT) {
    return { ok: false, error: "אווטאר לא קיים" };
  }
  return updateAvatarPath(presetAvatarPath(n));
}
