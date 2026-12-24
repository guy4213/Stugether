-- =============================================================================
-- Change Request 24.12.2026 — "דווח" and an admin audit log.
--
--   1. reports: a student reports a user, a room, a room message, a private
--      message or a general problem. Written only by submit_report, which
--      checks the reporter can really see the target and copies the reported
--      message itself. A Super Admin still cannot read any other message.
--   2. admin_audit_log: what admins changed, and which private data they opened.
-- =============================================================================

CREATE TABLE public.reports (
  id               uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_id      uuid        REFERENCES public.profiles (id) ON DELETE SET NULL,
  target_type      text        NOT NULL CHECK (target_type IN
                     ('user', 'room', 'room_message', 'direct_message', 'general')),
  target_user_id   uuid        REFERENCES public.profiles (id) ON DELETE SET NULL,
  room_id          uuid        REFERENCES public.rooms (id) ON DELETE SET NULL,
  message_id       uuid        REFERENCES public.messages (id) ON DELETE SET NULL,
  dm_message_id    uuid        REFERENCES public.direct_messages (id) ON DELETE SET NULL,
  -- What was reported, whatever happens to the row later.
  target_key       uuid,
  target_label     text,
  reason           text        NOT NULL CHECK (reason IN (
                     'harassment', 'abuse', 'fake_profile', 'personal_data', 'spam',
                     'inappropriate', 'sexual_harassment', 'discrimination', 'scam',
                     'room_behavior', 'harassing_messages', 'service_abuse',
                     'duplicate_account', 'privacy', 'copyright', 'bug', 'misleading', 'other')),
  detail           text        CHECK (char_length(detail) <= 1000),
  content_snapshot text,
  status           text        NOT NULL DEFAULT 'open'
                     CHECK (status IN ('open', 'handled', 'dismissed')),
  handled_by       uuid        REFERENCES public.profiles (id) ON DELETE SET NULL,
  handled_at       timestamptz,
  admin_note       text        CHECK (char_length(admin_note) <= 1000),
  created_at       timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX reports_status_created_idx ON public.reports (status, created_at DESC);
CREATE INDEX reports_reporter_created_idx ON public.reports (reporter_id, created_at DESC);

ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reports FORCE ROW LEVEL SECURITY;
REVOKE ALL ON public.reports FROM PUBLIC, anon, authenticated;
-- detail / content_snapshot / admin_note are left out on purpose: they are read
-- only through admin_open_report, which records the access.
GRANT SELECT (id, reporter_id, target_type, target_user_id, room_id, target_label, reason,
              status, handled_by, handled_at, created_at)
  ON public.reports TO authenticated;
CREATE POLICY reports_select_admin ON public.reports FOR SELECT TO authenticated
  USING ((SELECT public.is_super_admin()));


CREATE TABLE public.admin_audit_log (
  id          bigint      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  actor_id    uuid        REFERENCES public.profiles (id) ON DELETE SET NULL,
  action      text        NOT NULL,
  target_id   uuid,
  details     jsonb       NOT NULL DEFAULT '{}',
  created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX admin_audit_log_created_idx ON public.admin_audit_log (created_at DESC);

ALTER TABLE public.admin_audit_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_audit_log FORCE ROW LEVEL SECURITY;
REVOKE ALL ON public.admin_audit_log FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.admin_audit_log TO authenticated;
CREATE POLICY admin_audit_log_select_admin ON public.admin_audit_log FOR SELECT TO authenticated
  USING ((SELECT public.is_super_admin()));


CREATE FUNCTION public.write_admin_audit(p_action text, p_target uuid, p_details jsonb DEFAULT '{}')
RETURNS void
LANGUAGE sql
VOLATILE
SECURITY DEFINER
SET search_path = ''
AS $$
  INSERT INTO public.admin_audit_log (actor_id, action, target_id, details)
  VALUES (auth.uid(), p_action, p_target, p_details);
$$;
REVOKE ALL ON FUNCTION public.write_admin_audit(text, uuid, jsonb)
  FROM PUBLIC, anon, authenticated, service_role;


-- -----------------------------------------------------------------------------
-- submit_report: p_target_id is the user / room / message being reported, NULL
-- for a general report.
-- -----------------------------------------------------------------------------
CREATE FUNCTION public.submit_report(
  p_target_type text,
  p_target_id   uuid,
  p_reason      text,
  p_detail      text DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
VOLATILE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_uid     uuid := public.require_active_caller();
  v_user    uuid;
  v_room    uuid;
  v_message uuid;
  v_dm      uuid;
  v_label   text;
  v_content text;
  v_detail  text := NULLIF(pg_catalog.btrim(p_detail), '');
  v_id      uuid;
BEGIN
  IF p_target_type IS NULL OR p_reason IS NULL
     OR (p_target_type <> 'general' AND p_target_id IS NULL) THEN
    RAISE EXCEPTION 'INVALID_ARGUMENT' USING ERRCODE = '22023';
  END IF;

  IF p_target_type = 'user' THEN
    SELECT p.id, p.full_name, p.bio INTO v_user, v_label, v_content
      FROM public.profiles p WHERE p.id = p_target_id;
  ELSIF p_target_type = 'room' THEN
    SELECT r.id, r.name, r.topic INTO v_room, v_label, v_content
      FROM public.rooms r
     WHERE r.id = p_target_id AND public.is_room_member(r.id);
  ELSIF p_target_type = 'room_message' THEN
    -- Deleted messages of others are invisible to the reporter, so unreportable.
    SELECT m.id, m.room_id, m.sender_id, r.name, m.content
      INTO v_message, v_room, v_user, v_label, v_content
      FROM public.messages m
      JOIN public.rooms r ON r.id = m.room_id
     WHERE m.id = p_target_id
       AND m.deleted_at IS NULL
       AND public.is_room_member(m.room_id);
  ELSIF p_target_type = 'direct_message' THEN
    SELECT d.id, d.sender_id, p.full_name, d.content
      INTO v_dm, v_user, v_label, v_content
      FROM public.direct_messages d
      JOIN public.conversations c ON c.id = d.conversation_id
      JOIN public.profiles p ON p.id = d.sender_id
     WHERE d.id = p_target_id
       AND d.deleted_at IS NULL
       AND v_uid IN (c.user_a_id, c.user_b_id);
  ELSIF p_target_type <> 'general' THEN
    RAISE EXCEPTION 'INVALID_ARGUMENT' USING ERRCODE = '22023';
  END IF;

  IF p_target_type <> 'general' AND COALESCE(v_message, v_dm, v_room, v_user) IS NULL THEN
    RAISE EXCEPTION 'TARGET_NOT_FOUND' USING ERRCODE = 'P0002';
  END IF;
  IF v_user = v_uid THEN
    RAISE EXCEPTION 'CANNOT_REPORT_SELF' USING ERRCODE = 'P0001';
  END IF;

  -- One at a time per reporter, so the limits below cannot be raced.
  PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('report:' || v_uid::text));

  IF p_target_id IS NOT NULL AND EXISTS (
    SELECT 1 FROM public.reports x
     WHERE x.reporter_id = v_uid AND x.target_type = p_target_type
       AND x.target_key = p_target_id AND x.status = 'open'
  ) THEN
    RAISE EXCEPTION 'ALREADY_REPORTED' USING ERRCODE = 'P0001';
  END IF;
  IF (SELECT pg_catalog.count(*) FROM public.reports x
       WHERE x.reporter_id = v_uid
         AND x.created_at > pg_catalog.now() - interval '24 hours') >= 10 THEN
    RAISE EXCEPTION 'REPORT_LIMIT' USING ERRCODE = 'P0001';
  END IF;

  INSERT INTO public.reports (
    reporter_id, target_type, target_user_id, room_id, message_id, dm_message_id,
    target_key, target_label, reason, detail, content_snapshot)
  VALUES (
    v_uid, p_target_type, v_user, v_room, v_message, v_dm,
    CASE WHEN p_target_type <> 'general' THEN p_target_id END,
    v_label, p_reason, v_detail, v_content)
  RETURNING id INTO v_id;
  RETURN v_id;
END;
$$;
REVOKE ALL ON FUNCTION public.submit_report(text, uuid, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.submit_report(text, uuid, text, text) TO authenticated;


CREATE FUNCTION public.admin_open_report(p_report_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
VOLATILE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_r public.reports%ROWTYPE;
BEGIN
  IF NOT public.is_super_admin() THEN
    RAISE EXCEPTION 'NOT_ALLOWED' USING ERRCODE = '42501';
  END IF;
  SELECT * INTO v_r FROM public.reports r WHERE r.id = p_report_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'TARGET_NOT_FOUND' USING ERRCODE = 'P0002';
  END IF;
  PERFORM public.write_admin_audit('report_viewed', p_report_id);
  RETURN pg_catalog.jsonb_build_object(
    'detail', v_r.detail,
    'content_snapshot', v_r.content_snapshot,
    'admin_note', v_r.admin_note);
END;
$$;
REVOKE ALL ON FUNCTION public.admin_open_report(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_open_report(uuid) TO authenticated;


CREATE FUNCTION public.admin_handle_report(p_report_id uuid, p_status text, p_note text DEFAULT NULL)
RETURNS void
LANGUAGE plpgsql
VOLATILE
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF NOT public.is_super_admin() THEN
    RAISE EXCEPTION 'NOT_ALLOWED' USING ERRCODE = '42501';
  END IF;
  UPDATE public.reports r
     SET status     = p_status,
         admin_note = NULLIF(pg_catalog.btrim(p_note), ''),
         handled_by = CASE WHEN p_status <> 'open' THEN auth.uid() END,
         handled_at = CASE WHEN p_status <> 'open' THEN pg_catalog.now() END
   WHERE r.id = p_report_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'TARGET_NOT_FOUND' USING ERRCODE = 'P0002';
  END IF;
  PERFORM public.write_admin_audit(
    'report_handled', p_report_id, pg_catalog.jsonb_build_object('status', p_status));
END;
$$;
REVOKE ALL ON FUNCTION public.admin_handle_report(uuid, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_handle_report(uuid, text, text) TO authenticated;


CREATE FUNCTION public.admin_log_user_view(p_user_id uuid)
RETURNS void
LANGUAGE plpgsql
VOLATILE
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF NOT public.is_super_admin() THEN
    RAISE EXCEPTION 'NOT_ALLOWED' USING ERRCODE = '42501';
  END IF;
  PERFORM public.write_admin_audit('user_details_viewed', p_user_id);
END;
$$;
REVOKE ALL ON FUNCTION public.admin_log_user_view(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_log_user_view(uuid) TO authenticated;


-- -----------------------------------------------------------------------------
-- Admin changes are recorded by triggers, whichever path made them.
-- -----------------------------------------------------------------------------
CREATE FUNCTION public.audit_profile_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  -- A change to my own row is not an admin action (e.g. account deletion).
  IF auth.uid() IS DISTINCT FROM NEW.id THEN
    IF OLD.role IS DISTINCT FROM NEW.role THEN
      PERFORM public.write_admin_audit(
        'role_changed', NEW.id, pg_catalog.jsonb_build_object('role', NEW.role));
    END IF;
    IF OLD.is_active IS DISTINCT FROM NEW.is_active THEN
      PERFORM public.write_admin_audit(
        CASE WHEN NEW.is_active THEN 'user_activated' ELSE 'user_deactivated' END, NEW.id);
    END IF;
  END IF;
  RETURN NULL;
END;
$$;
REVOKE ALL ON FUNCTION public.audit_profile_change() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER profiles_admin_audit AFTER UPDATE OF role, is_active ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.audit_profile_change();

CREATE FUNCTION public.audit_admin_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF public.is_super_admin() THEN
    IF TG_TABLE_NAME = 'rooms' THEN
      PERFORM public.write_admin_audit('room_closed', NEW.id);
    ELSE
      PERFORM public.write_admin_audit(
        'ai_settings_changed', NULL, pg_catalog.jsonb_build_object('ai_enabled', NEW.ai_enabled));
    END IF;
  END IF;
  RETURN NULL;
END;
$$;
REVOKE ALL ON FUNCTION public.audit_admin_change() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER rooms_admin_audit AFTER UPDATE OF status ON public.rooms
  FOR EACH ROW WHEN (OLD.status IS DISTINCT FROM NEW.status AND NEW.status = 'closed')
  EXECUTE FUNCTION public.audit_admin_change();
CREATE TRIGGER app_settings_admin_audit AFTER UPDATE ON public.app_settings
  FOR EACH ROW EXECUTE FUNCTION public.audit_admin_change();
