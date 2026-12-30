-- =============================================================================
-- New ready-made avatars (client, 30.12.2026)
-- =============================================================================
-- The 12 SVG avatars of 20261112000002 are replaced by 35 images
-- (public/avatars/presets/avatar-01..35.webp). Profiles that picked an old
-- one move to the new avatar with the same number. The app still shows an
-- old path the same way, and the CHECK still accepts it, so the order of
-- this migration and the deploy does not matter.

ALTER TABLE public.profiles DROP CONSTRAINT profiles_avatar_url_own_object_path;

UPDATE public.profiles
   SET avatar_url = pg_catalog.regexp_replace(avatar_url, '\.svg$', '.webp')
 WHERE avatar_url ~ '^presets/avatar-(0[1-9]|1[0-2])\.svg$';

ALTER TABLE public.profiles ADD CONSTRAINT profiles_avatar_url_own_object_path CHECK (
  avatar_url IS NULL
  OR avatar_url ~ ('^' || id::text || '/[A-Za-z0-9][A-Za-z0-9._-]{0,199}$')
  OR avatar_url ~ '^presets/avatar-(0[1-9]|[12][0-9]|3[0-5])\.webp$'
  OR avatar_url ~ '^presets/avatar-(0[1-9]|1[0-2])\.svg$'
);
