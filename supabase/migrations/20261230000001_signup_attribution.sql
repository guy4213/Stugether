-- =============================================================================
-- Sign-up attribution and the Meta Pixel conversion (Change Request 30.12.2026,
-- SPEC §4.1; "StuGether Meta Pixel and Events Spec", Upline Digital).
--
-- profiles gains the ad source of each new account (utm_* and Meta's fbclid,
-- kept by the browser from the first visit) and signup_conversion_at: when the
-- CompleteRegistration event was claimed for it. claim_signup_conversion()
-- sets both once, atomically, so a new account is a conversion exactly once,
-- whatever the device or the number of tabs.
--
-- Accounts that already exist are not new sign-ups: they are marked as
-- claimed here and never fire the event.
--
-- The columns are readable by the account itself and by Super Admin (the
-- profiles policies); public_profiles lists its columns, so they are not
-- shown to other students. A student cannot write them directly (the guard
-- trigger), and they are cleared when the account is deleted.
-- =============================================================================

ALTER TABLE public.profiles
  ADD COLUMN utm_source           text CHECK (pg_catalog.char_length(utm_source)   <= 200),
  ADD COLUMN utm_medium           text CHECK (pg_catalog.char_length(utm_medium)   <= 200),
  ADD COLUMN utm_campaign         text CHECK (pg_catalog.char_length(utm_campaign) <= 200),
  ADD COLUMN utm_content          text CHECK (pg_catalog.char_length(utm_content)  <= 200),
  ADD COLUMN utm_term             text CHECK (pg_catalog.char_length(utm_term)     <= 200),
  ADD COLUMN fbclid               text CHECK (pg_catalog.char_length(fbclid)       <= 500),
  ADD COLUMN landing_at           timestamptz,
  ADD COLUMN signup_conversion_at timestamptz;

UPDATE public.profiles SET signup_conversion_at = created_at;

-- -----------------------------------------------------------------------------
-- Guard: the account columns of 20261224000003 plus the new ones.
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.guard_profile_account_columns()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  IF current_user IN ('anon', 'authenticated') AND (
       NEW.terms_accepted_at     IS DISTINCT FROM OLD.terms_accepted_at
    OR NEW.terms_version         IS DISTINCT FROM OLD.terms_version
    OR NEW.marketing_consent_at  IS DISTINCT FROM OLD.marketing_consent_at
    OR NEW.deletion_requested_at IS DISTINCT FROM OLD.deletion_requested_at
    OR NEW.deleted_at            IS DISTINCT FROM OLD.deleted_at
    OR NEW.utm_source            IS DISTINCT FROM OLD.utm_source
    OR NEW.utm_medium            IS DISTINCT FROM OLD.utm_medium
    OR NEW.utm_campaign          IS DISTINCT FROM OLD.utm_campaign
    OR NEW.utm_content           IS DISTINCT FROM OLD.utm_content
    OR NEW.utm_term              IS DISTINCT FROM OLD.utm_term
    OR NEW.fbclid                IS DISTINCT FROM OLD.fbclid
    OR NEW.landing_at            IS DISTINCT FROM OLD.landing_at
    OR NEW.signup_conversion_at  IS DISTINCT FROM OLD.signup_conversion_at
  ) THEN
    RAISE EXCEPTION 'PROFILE_PRIVILEGED_COLUMN' USING ERRCODE = '42501';
  END IF;

  IF NEW.is_active AND NOT OLD.is_active THEN
    IF OLD.deleted_at IS NOT NULL THEN
      RAISE EXCEPTION 'ACCOUNT_DELETED' USING ERRCODE = 'P0001';
    END IF;
    NEW.deletion_requested_at := NULL;
  END IF;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.guard_profile_account_columns() FROM PUBLIC, anon, authenticated;

-- -----------------------------------------------------------------------------
-- A deleted account keeps no ad source (handle_auth_user_deleted sets
-- deleted_at on the placeholder profile it keeps).
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.clear_profile_attribution_on_delete()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  NEW.utm_source   := NULL;
  NEW.utm_medium   := NULL;
  NEW.utm_campaign := NULL;
  NEW.utm_content  := NULL;
  NEW.utm_term     := NULL;
  NEW.fbclid       := NULL;
  NEW.landing_at   := NULL;
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.clear_profile_attribution_on_delete() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER profiles_clear_attribution_on_delete
  BEFORE UPDATE OF deleted_at ON public.profiles
  FOR EACH ROW
  WHEN (NEW.deleted_at IS NOT NULL AND OLD.deleted_at IS NULL)
  EXECUTE FUNCTION public.clear_profile_attribution_on_delete();

-- -----------------------------------------------------------------------------
-- claim_signup_conversion(p_attribution) — the signed-in caller's new account
-- became a conversion. Stores the ad source the browser kept (unknown keys
-- ignored, values trimmed and cut, control characters dropped) and returns
-- true the first time only; false for an account already claimed, including
-- every account that existed before this migration.
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.attribution_text(p_value text, p_max int)
RETURNS text
LANGUAGE sql
IMMUTABLE
SET search_path = ''
AS $$
  SELECT NULLIF(
           pg_catalog.left(
             pg_catalog.btrim(pg_catalog.regexp_replace(COALESCE(p_value, ''), '[[:cntrl:]]', '', 'g')),
             p_max
           ),
           ''
         );
$$;

REVOKE ALL ON FUNCTION public.attribution_text(text, int) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.claim_signup_conversion(p_attribution jsonb DEFAULT NULL)
RETURNS boolean
LANGUAGE plpgsql
VOLATILE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_uid     uuid  := public.require_active_caller();
  v_a       jsonb := CASE WHEN pg_catalog.jsonb_typeof(p_attribution) = 'object'
                          THEN p_attribution ELSE '{}'::jsonb END;
  v_landing timestamptz;
BEGIN
  BEGIN
    v_landing := (v_a ->> 'landing_at')::timestamptz;
    IF v_landing > pg_catalog.now() OR v_landing < pg_catalog.now() - interval '1 year' THEN
      v_landing := NULL;
    END IF;
  EXCEPTION WHEN others THEN
    v_landing := NULL;
  END;

  UPDATE public.profiles
     SET signup_conversion_at = pg_catalog.now(),
         utm_source   = public.attribution_text(v_a ->> 'utm_source', 200),
         utm_medium   = public.attribution_text(v_a ->> 'utm_medium', 200),
         utm_campaign = public.attribution_text(v_a ->> 'utm_campaign', 200),
         utm_content  = public.attribution_text(v_a ->> 'utm_content', 200),
         utm_term     = public.attribution_text(v_a ->> 'utm_term', 200),
         fbclid       = public.attribution_text(v_a ->> 'fbclid', 500),
         landing_at   = v_landing
   WHERE id = v_uid
     AND signup_conversion_at IS NULL;

  RETURN FOUND;
END;
$$;

REVOKE ALL ON FUNCTION public.claim_signup_conversion(jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.claim_signup_conversion(jsonb) TO authenticated;
