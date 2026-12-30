import { hashString } from "@/lib/ui/tones";

// Ready-made avatars (client QA 11.2026; new set of 35, 30.12.2026): instead
// of initials, a student with no photo picks one of these — or gets one
// automatically, chosen by id. The files ship with the app
// (public/avatars/presets) and profiles.avatar_url stores
// "presets/avatar-NN.webp" (CHECK in 20261230000002_preset_avatars_v2.sql).
// The first set was SVG ("presets/avatar-NN.svg", 1-12): those paths still
// show, as the new avatar with the same number.
export const PRESET_AVATAR_COUNT = 35;
export const PRESET_AVATAR_PREFIX = "presets/";

export function presetAvatarPath(n: number): string {
  return `${PRESET_AVATAR_PREFIX}avatar-${String(n).padStart(2, "0")}.webp`;
}

export const PRESET_AVATAR_PATHS = Array.from({ length: PRESET_AVATAR_COUNT }, (_, i) =>
  presetAvatarPath(i + 1),
);

const LEGACY_PRESET_RE = /^presets\/avatar-(0[1-9]|1[0-2])\.svg$/;

/** A stored preset path in today's form (an old "….svg" becomes "….webp"). */
export function currentPresetPath(path: string): string {
  return LEGACY_PRESET_RE.test(path) ? path.replace(/\.svg$/, ".webp") : path;
}

export function isPresetAvatarPath(path: string | null | undefined): boolean {
  return !!path && PRESET_AVATAR_PATHS.includes(currentPresetPath(path));
}

// The automatic avatar of someone who never chose one: stable per person.
export function defaultAvatarFor(id: string): string {
  return presetAvatarPath((hashString(id) % PRESET_AVATAR_COUNT) + 1);
}
