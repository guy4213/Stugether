-- =============================================================================
-- 20261224000003_account_deletion_consents.sql
-- Change Request (24.12.2026, client privacy requirements):
--   1. profiles: phone, terms / marketing consents, deletion request state.
--   2. Account deletion: the user asks, has 14 days to restore, then the app
--      deletes the auth user (app/api/cron/daily). Deleting the auth user (from
--      the app or the dashboard) removes the personal data; messages other
--      people can see stay under "משתמש שנמחק".
--   3. Content of messages deleted more than 30 days ago is erased.
-- Compatible with the code that runs today: new columns are nullable and the
-- new complete_onboarding arguments have defaults.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. profiles
-- -----------------------------------------------------------------------------
ALTER TABLE public.profiles
  ADD COLUMN phone                 text
    CONSTRAINT profiles_phone_check CHECK (phone ~ '^[+]?[0-9]{9,15}$'),
  ADD COLUMN terms_accepted_at     timestamptz,
  ADD COLUMN terms_version         text CHECK (pg_catalog.char_length(terms_version) <= 40),
  ADD COLUMN marketing_consent_at  timestamptz,
  ADD COLUMN deletion_requested_at timestamptz,
  ADD COLUMN deleted_at            timestamptz;

-- A deleted account keeps a placeholder row (other people's rooms and chats
-- point at it), so profiles can no longer depend on the auth user. Removal is
-- handled by handle_auth_user_deleted() below.
ALTER TABLE public.profiles DROP CONSTRAINT profiles_id_fkey;

-- -----------------------------------------------------------------------------
-- 2. Guards
-- -----------------------------------------------------------------------------
-- As in 20260913000001, plus one exception: request_ / cancel_account_deletion
-- flip the caller's own is_active (never the role). They mark that with a
-- transaction-local setting.
CREATE OR REPLACE FUNCTION public.guard_profile_privileged_columns()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_uid      uuid := auth.uid();
  v_is_admin boolean;
BEGIN
  IF v_uid IS NULL THEN
    RETURN NEW;  -- service_role / postgres / migrations
  END IF;

  SELECT EXISTS (
    SELECT 1
    FROM public.profiles p
    WHERE p.id = v_uid
      AND p.role = 'super_admin'
      AND p.is_active
  ) INTO v_is_admin;

  IF TG_OP = 'INSERT' THEN
    IF NOT v_is_admin THEN
      NEW.role := 'student';
      NEW.is_active := true;
    END IF;
    RETURN NEW;
  END IF;

  -- UPDATE
  IF NEW.id IS DISTINCT FROM OLD.id OR NEW.created_at IS DISTINCT FROM OLD.created_at THEN
    RAISE EXCEPTION 'PROFILE_IMMUTABLE_COLUMN'
      USING ERRCODE = '42501', DETAIL = 'id and created_at cannot be changed';
  END IF;

  IF (NEW.role IS DISTINCT FROM OLD.role OR NEW.is_active IS DISTINCT FROM OLD.is_active)
     AND NOT v_is_admin
     AND NOT (
       NEW.role IS NOT DISTINCT FROM OLD.role
       AND COALESCE(pg_catalog.current_setting('stugether.self_activation', true), '') = OLD.id::text
     ) THEN
    RAISE EXCEPTION 'PROFILE_PRIVILEGED_COLUMN'
      USING ERRCODE = '42501', DETAIL = 'role and is_active can only be changed by a super_admin';
  END IF;

  RETURN NEW;
END;
$$;

-- SECURITY INVOKER on purpose: current_user is 'authenticated' for a direct
-- update and the function owner inside the SECURITY DEFINER RPCs.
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

CREATE TRIGGER profiles_guard_account_columns
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.guard_profile_account_columns();

-- -----------------------------------------------------------------------------
-- 3. request / cancel
-- -----------------------------------------------------------------------------
-- Disabling the account releases its rooms (ownership handoff) through
-- profiles_release_rooms_on_deactivation.
CREATE OR REPLACE FUNCTION public.request_account_deletion()
RETURNS void
LANGUAGE plpgsql
VOLATILE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_uid uuid := public.require_active_caller();
BEGIN
  IF public.is_super_admin() AND NOT EXISTS (
    SELECT 1 FROM public.profiles p
     WHERE p.role = 'super_admin' AND p.is_active AND p.id <> v_uid
  ) THEN
    RAISE EXCEPTION 'LAST_ADMIN' USING ERRCODE = 'P0001';
  END IF;

  PERFORM pg_catalog.set_config('stugether.self_activation', v_uid::text, true);
  UPDATE public.profiles
     SET is_active = false, deletion_requested_at = pg_catalog.now()
   WHERE id = v_uid;
  PERFORM pg_catalog.set_config('stugether.self_activation', '', true);
END;
$$;

-- Restores a pending request only: a suspended account has no request.
CREATE OR REPLACE FUNCTION public.cancel_account_deletion()
RETURNS void
LANGUAGE plpgsql
VOLATILE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_uid uuid := auth.uid();
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'NOT_AUTHENTICATED' USING ERRCODE = '42501';
  END IF;

  PERFORM pg_catalog.set_config('stugether.self_activation', v_uid::text, true);
  UPDATE public.profiles
     SET is_active = true
   WHERE id = v_uid AND deletion_requested_at IS NOT NULL AND deleted_at IS NULL;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'NOT_ALLOWED' USING ERRCODE = '42501';
  END IF;
  PERFORM pg_catalog.set_config('stugether.self_activation', '', true);
END;
$$;

REVOKE ALL ON FUNCTION public.request_account_deletion() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.request_account_deletion() TO authenticated;
REVOKE ALL ON FUNCTION public.cancel_account_deletion() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.cancel_account_deletion() TO authenticated;

-- -----------------------------------------------------------------------------
-- 4. The auth user was deleted: remove the personal data.
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.handle_auth_user_deleted()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  -- The lead goes with a real account only: an account created and removed at
  -- once (Google sign-in while signups are closed) must not take it.
  IF EXISTS (
    SELECT 1 FROM public.profiles p
     WHERE p.id = OLD.id
       AND (p.onboarded_at IS NOT NULL OR p.deletion_requested_at IS NOT NULL)
  ) THEN
    DELETE FROM public.early_access_leads l WHERE l.email = pg_catalog.lower(OLD.email);
  END IF;

  -- Releases rooms and invitations if the account was still active.
  UPDATE public.profiles SET is_active = false WHERE id = OLD.id AND is_active;

  -- Notifications they caused carry their name in the text.
  DELETE FROM public.notifications n WHERE n.user_id = OLD.id OR n.actor_id = OLD.id;

  -- Without anything other people can see, the whole profile goes.
  IF NOT (
       EXISTS (SELECT 1 FROM public.messages m WHERE m.sender_id = OLD.id)
    OR EXISTS (SELECT 1 FROM public.ai_runs a WHERE a.requested_by = OLD.id)
    OR EXISTS (SELECT 1 FROM public.rooms r WHERE r.created_by = OLD.id)
    OR EXISTS (SELECT 1 FROM public.conversations c
                WHERE c.user_a_id = OLD.id OR c.user_b_id = OLD.id)
    OR EXISTS (SELECT 1 FROM public.room_exercises e WHERE e.created_by = OLD.id)
    OR EXISTS (SELECT 1 FROM public.room_sessions s WHERE s.proposed_by = OLD.id)
  ) THEN
    DELETE FROM public.profiles WHERE id = OLD.id;
    RETURN NULL;
  END IF;

  DELETE FROM public.enrollments              WHERE user_id = OLD.id;
  DELETE FROM public.course_favorites         WHERE user_id = OLD.id;
  DELETE FROM public.notification_preferences WHERE user_id = OLD.id;
  DELETE FROM public.topic_progress           WHERE user_id = OLD.id;
  DELETE FROM public.study_availability       WHERE user_id = OLD.id;
  DELETE FROM public.event_registrations      WHERE user_id = OLD.id;
  DELETE FROM public.room_join_requests       WHERE user_id = OLD.id;
  DELETE FROM public.room_seat_watches        WHERE user_id = OLD.id;
  DELETE FROM public.room_session_votes       WHERE user_id = OLD.id;
  DELETE FROM public.room_session_rsvps       WHERE user_id = OLD.id;
  DELETE FROM public.conversation_reads       WHERE user_id = OLD.id;
  DELETE FROM public.room_invitations
   WHERE inviter_id = OLD.id OR invitee_user_id = OLD.id;
  DELETE FROM public.friendships
   WHERE requester_id = OLD.id OR addressee_id = OLD.id;
  DELETE FROM public.user_blocks
   WHERE blocker_id = OLD.id OR blocked_id = OLD.id;

  UPDATE public.profiles
     SET full_name             = 'משתמש שנמחק',
         avatar_url            = NULL,
         bio                   = NULL,
         institution_id        = NULL,
         department_id         = NULL,
         study_year            = NULL,
         city                  = NULL,
         track                 = NULL,
         semester              = NULL,
         hobbies               = '{}',
         study_times           = '{}',
         learning_styles       = '{}',
         phone                 = NULL,
         terms_accepted_at     = NULL,
         terms_version         = NULL,
         marketing_consent_at  = NULL,
         last_seen_at          = NULL,
         role                  = 'student',
         deletion_requested_at = NULL,
         deleted_at            = pg_catalog.now()
   WHERE id = OLD.id;

  RETURN NULL;
END;
$$;

REVOKE ALL ON FUNCTION public.handle_auth_user_deleted() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER on_auth_user_deleted
  AFTER DELETE ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_auth_user_deleted();

-- Same view as 20261114000011; the placeholder of a deleted account is visible
-- (it holds only the name) so old messages still have an author.
CREATE OR REPLACE VIEW public.public_profiles
WITH (security_barrier = true)
AS
  SELECT p.id,
         p.full_name,
         p.avatar_url,
         p.institution_id,
         p.department_id,
         p.study_year,
         p.city,
         p.last_seen_at,
         p.track,
         p.semester,
         p.hobbies,
         (p.is_active AND p.role = 'student') AS listed,
         p.study_times,
         p.learning_styles
    FROM public.profiles p
   WHERE auth.uid() IS NOT NULL
     AND (
       p.id = auth.uid()
       OR public.is_super_admin()
       OR (p.is_active AND p.role = 'student')
       OR public.shares_room_with(p.id)
       OR (p.is_active AND p.role = 'super_admin' AND public.has_social_link(p.id))
       OR p.deleted_at IS NOT NULL
     );

REVOKE ALL ON public.public_profiles FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.public_profiles TO authenticated, service_role;

-- -----------------------------------------------------------------------------
-- 5. Marketing consent (given or withdrawn at any time).
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.set_marketing_consent(p_consent boolean)
RETURNS void
LANGUAGE plpgsql
VOLATILE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_uid uuid := public.require_active_caller();
BEGIN
  UPDATE public.profiles
     SET marketing_consent_at =
           CASE WHEN p_consent THEN COALESCE(marketing_consent_at, pg_catalog.now()) END
   WHERE id = v_uid;
END;
$$;

REVOKE ALL ON FUNCTION public.set_marketing_consent(boolean) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.set_marketing_consent(boolean) TO authenticated;

-- -----------------------------------------------------------------------------
-- 6. Erase the content of messages deleted more than 30 days ago (daily cron).
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.purge_deleted_messages()
RETURNS int
LANGUAGE plpgsql
VOLATILE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_rooms  int;
  v_direct int;
BEGIN
  UPDATE public.messages
     SET content = '', metadata = '{}'::jsonb
   WHERE deleted_at < pg_catalog.now() - interval '30 days'
     AND (content <> '' OR metadata <> '{}'::jsonb);
  GET DIAGNOSTICS v_rooms = ROW_COUNT;

  -- direct_messages.content cannot be empty.
  UPDATE public.direct_messages
     SET content = '-'
   WHERE deleted_at < pg_catalog.now() - interval '30 days'
     AND content <> '-';
  GET DIAGNOSTICS v_direct = ROW_COUNT;

  RETURN v_rooms + v_direct;
END;
$$;

REVOKE ALL ON FUNCTION public.purge_deleted_messages() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.purge_deleted_messages() TO service_role;

-- -----------------------------------------------------------------------------
-- 7. complete_onboarding (20261027000001) + phone, marketing and terms.
--    The new arguments have defaults, so the deployed code keeps working.
-- -----------------------------------------------------------------------------
DROP FUNCTION public.complete_onboarding(
  text, uuid, uuid, smallint, smallint, text, text[], text[], text[], uuid[]
);
CREATE OR REPLACE FUNCTION public.complete_onboarding(
  p_full_name       text,
  p_institution_id  uuid,
  p_department_id   uuid,
  p_study_year      smallint,
  p_semester        smallint,
  p_track           text,
  p_hobbies         text[],
  p_study_times     text[],
  p_learning_styles text[],
  p_course_ids      uuid[],
  p_phone           text DEFAULT NULL,
  p_marketing       boolean DEFAULT false,
  p_terms_version   text DEFAULT NULL
)
RETURNS int
LANGUAGE plpgsql
VOLATILE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_uid       uuid := public.require_active_caller();
  v_name      text := pg_catalog.btrim(COALESCE(p_full_name, ''));
  v_courses   uuid[];
  v_valid     int;
  v_enrolled  int;
BEGIN
  -- Lock the caller's row: two concurrent submits finish once.
  PERFORM 1 FROM public.profiles p
   WHERE p.id = v_uid AND p.onboarded_at IS NULL
     FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'ALREADY_ONBOARDED' USING ERRCODE = 'P0001';
  END IF;

  IF pg_catalog.char_length(v_name) NOT BETWEEN 1 AND 120
     OR p_institution_id IS NULL
     OR p_department_id IS NULL
     OR p_study_year IS NULL OR p_study_year NOT BETWEEN 1 AND 10
     OR p_semester IS NULL OR p_semester NOT BETWEEN 1 AND 3
     OR p_track IS NULL OR p_track NOT IN ('day', 'evening')
     OR COALESCE(cardinality(p_hobbies), 0) <> 3
     OR (SELECT count(DISTINCT h) FROM pg_catalog.unnest(p_hobbies) AS h) <> 3
     OR COALESCE(cardinality(p_study_times), 0) < 1
     OR COALESCE(cardinality(p_learning_styles), 0) <> 3
     OR (SELECT count(DISTINCT s) FROM pg_catalog.unnest(p_learning_styles) AS s) <> 3
     OR p_phone !~ '^[+]?[0-9]{9,15}$'
  THEN
    RAISE EXCEPTION 'INVALID_ARGUMENT' USING ERRCODE = '22023';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.departments d
     WHERE d.id = p_department_id
       AND d.institution_id = p_institution_id
       AND d.is_active
  ) OR NOT EXISTS (
    SELECT 1 FROM public.institutions i
     WHERE i.id = p_institution_id AND i.is_active
  ) THEN
    RAISE EXCEPTION 'INVALID_DEPARTMENT' USING ERRCODE = 'P0001';
  END IF;

  SELECT COALESCE(array_agg(DISTINCT c), '{}') INTO v_courses
    FROM pg_catalog.unnest(p_course_ids) AS c
   WHERE c IS NOT NULL;

  SELECT count(*) INTO v_valid
    FROM public.courses c
   WHERE c.id = ANY (v_courses)
     AND c.institution_id = p_institution_id
     AND c.is_active;

  IF cardinality(v_courses) NOT BETWEEN 1 AND 30 OR v_valid <> cardinality(v_courses) THEN
    RAISE EXCEPTION 'INVALID_COURSES' USING ERRCODE = 'P0001';
  END IF;

  UPDATE public.profiles
     SET full_name       = v_name,
         institution_id  = p_institution_id,
         department_id   = p_department_id,
         study_year      = p_study_year,
         semester        = p_semester,
         track           = p_track,
         hobbies         = p_hobbies,
         study_times     = (SELECT array_agg(DISTINCT t) FROM pg_catalog.unnest(p_study_times) AS t),
         learning_styles = p_learning_styles,
         onboarded_at    = pg_catalog.now(),
         phone           = COALESCE(p_phone, phone),
         marketing_consent_at = CASE WHEN p_marketing THEN pg_catalog.now() END,
         terms_version   = p_terms_version,
         terms_accepted_at = CASE WHEN p_terms_version IS NOT NULL THEN pg_catalog.now() END
   WHERE id = v_uid;

  INSERT INTO public.enrollments (user_id, course_id)
  SELECT v_uid, c FROM pg_catalog.unnest(v_courses) AS c
  ON CONFLICT (user_id, course_id) DO NOTHING;

  GET DIAGNOSTICS v_enrolled = ROW_COUNT;
  RETURN v_enrolled;
END;
$$;

REVOKE ALL ON FUNCTION public.complete_onboarding(
  text, uuid, uuid, smallint, smallint, text, text[], text[], text[], uuid[], text, boolean, text
) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.complete_onboarding(
  text, uuid, uuid, smallint, smallint, text, text[], text[], text[], uuid[], text, boolean, text
) TO authenticated;

-- -----------------------------------------------------------------------------
-- 8. Early-access form: the separate marketing box.
--    submit_early_access_lead (20261209000001) gets p_marketing with a default,
--    so the deployed route keeps working.
-- -----------------------------------------------------------------------------
ALTER TABLE public.early_access_leads ADD COLUMN marketing_consent_at timestamptz;

DROP FUNCTION public.submit_early_access_lead(text, text, text, text, text, text, text, text);
CREATE OR REPLACE FUNCTION public.submit_early_access_lead(
  p_name         text,
  p_email        text,
  p_phone        text,
  p_consent_text text,
  p_form         text DEFAULT NULL,
  p_source       text DEFAULT NULL,
  p_visitor      text DEFAULT NULL,
  p_device       text DEFAULT NULL,
  p_marketing    boolean DEFAULT false
)
RETURNS text
LANGUAGE plpgsql
VOLATILE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_name    text := pg_catalog.btrim(pg_catalog.regexp_replace(COALESCE(p_name, ''), '\s+', ' ', 'g'));
  v_email   text := pg_catalog.lower(pg_catalog.btrim(COALESCE(p_email, '')));
  v_phone   text := pg_catalog.regexp_replace(pg_catalog.btrim(COALESCE(p_phone, '')), '[\s().-]', '', 'g');
  v_visitor text := public.early_access_token(p_visitor, 64);
  v_id      bigint;
BEGIN
  IF pg_catalog.char_length(v_name) NOT BETWEEN 2 AND 120
     OR v_name ~ '^[=+@-]'
     OR v_name ~ '[<>[:cntrl:]]'
     OR v_email !~ '^[a-z0-9][a-z0-9._%+-]*@[a-z0-9.-]+[.][a-z]{2,}$'
     OR pg_catalog.char_length(v_email) > 254
     OR v_phone !~ '^[+]?[0-9]{9,15}$'
     OR p_consent_text IS NULL
     OR pg_catalog.btrim(p_consent_text) = ''
  THEN
    RAISE EXCEPTION 'INVALID_ARGUMENT' USING ERRCODE = '22023';
  END IF;

  IF (SELECT pg_catalog.count(*) FROM public.early_access_leads l
       WHERE l.created_at > pg_catalog.now() - interval '10 minutes') >= 300
     OR (v_visitor IS NOT NULL AND
         (SELECT pg_catalog.count(*) FROM public.early_access_leads l
           WHERE l.visitor_id = v_visitor
             AND l.created_at > pg_catalog.now() - interval '1 hour') >= 5)
  THEN
    RAISE EXCEPTION 'RATE_LIMITED' USING ERRCODE = 'P0001';
  END IF;

  INSERT INTO public.early_access_leads
    (full_name, email, phone, consent_text, form, source, visitor_id, device,
     marketing_consent_at)
  VALUES (
    v_name, v_email, v_phone,
    pg_catalog.left(pg_catalog.btrim(p_consent_text), 40),
    CASE WHEN p_form IN ('hero', 'dialog') THEN p_form END,
    public.early_access_token(p_source, 40),
    v_visitor,
    CASE WHEN p_device IN ('mobile', 'tablet', 'desktop') THEN p_device END,
    CASE WHEN p_marketing THEN pg_catalog.now() END
  )
  ON CONFLICT (email) DO NOTHING
  RETURNING id INTO v_id;

  RETURN CASE WHEN v_id IS NULL THEN 'existing' ELSE 'new' END;
END;
$$;

REVOKE ALL ON FUNCTION public.submit_early_access_lead(text, text, text, text, text, text, text, text, boolean)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.submit_early_access_lead(text, text, text, text, text, text, text, text, boolean)
  TO service_role;
