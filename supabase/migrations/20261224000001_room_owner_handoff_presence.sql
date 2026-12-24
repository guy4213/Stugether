-- =============================================================================
-- Change Request 24.12.2026 — rooms stay when the owner leaves; real in-room
-- presence.
--
--   1. leave_room: the owner leaving hands the room to the longest-standing
--      active member (who is notified). Only when nobody is left is the room
--      deleted. Replaces the delete-on-owner-leave rule of 20261112000003.
--   2. delete_room: the current owner deletes the room for everyone, on purpose.
--   3. room_members.last_in_room_at + touch_room_presence: "live" used to mean
--      "a member is somewhere on the site", so a closed room tab still showed
--      the room as active for minutes.
--   4. list_open_rooms: counts members inside the room, and shows the current
--      owner once the creator has left.
--
-- Safe to apply before the matching app code is deployed: no signature changes.
-- =============================================================================


-- -----------------------------------------------------------------------------
-- Internal: notify the other members, tell open screens, delete the room.
-- The caller has locked the room row and checked permissions.
-- -----------------------------------------------------------------------------
CREATE FUNCTION public.delete_room_and_notify(p_room_id uuid, p_body text)
RETURNS jsonb
LANGUAGE plpgsql
VOLATILE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_uid   uuid := auth.uid();
  v_room  public.rooms%ROWTYPE;
  v_files text[];
BEGIN
  SELECT * INTO v_room FROM public.rooms r WHERE r.id = p_room_id;

  -- storage.objects cannot be deleted from SQL: the Server Action removes these.
  SELECT COALESCE(pg_catalog.array_agg(e.file_path), '{}')
    INTO v_files
    FROM public.room_exercises e
   WHERE e.room_id = p_room_id
     AND e.file_path IS NOT NULL;

  INSERT INTO public.notifications (user_id, type, actor_id, course_id, title, body)
  SELECT rm.user_id, 'room_deleted', v_uid, v_room.course_id,
         pg_catalog.left('החדר „' || v_room.name || '” נמחק', 200),
         p_body
    FROM public.room_members rm
   WHERE rm.room_id = p_room_id
     AND rm.left_at IS NULL
     AND rm.user_id <> v_uid;

  -- Whoever is inside the room leaves the screen. Payload: the id only.
  PERFORM realtime.send(
    pg_catalog.jsonb_build_object('room_id', p_room_id),
    'room_deleted',
    'room:' || p_room_id::text,
    true
  );

  DELETE FROM public.rooms r WHERE r.id = p_room_id;

  RETURN pg_catalog.jsonb_build_object(
    'room_deleted', true,
    'file_paths', pg_catalog.to_jsonb(v_files)
  );
END;
$$;

REVOKE ALL ON FUNCTION public.delete_room_and_notify(uuid, text)
  FROM PUBLIC, anon, authenticated, service_role;


-- -----------------------------------------------------------------------------
-- leave_room(p_room_id) -> {"room_deleted": bool, "file_paths"?: [...]}
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.leave_room(p_room_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
VOLATILE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_uid       uuid := public.require_active_caller();
  v_role      text;
  v_room      public.rooms%ROWTYPE;
  v_new_owner uuid;
BEGIN
  IF p_room_id IS NULL THEN
    RAISE EXCEPTION 'INVALID_ARGUMENT' USING ERRCODE = '22023';
  END IF;

  -- Same lock order as accept_room_invitation: room, then members.
  SELECT * INTO v_room FROM public.rooms r WHERE r.id = p_room_id FOR UPDATE;

  SELECT rm.role INTO v_role
    FROM public.room_members rm
   WHERE rm.room_id = p_room_id
     AND rm.user_id = v_uid
     AND rm.left_at IS NULL
     FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'NOT_A_MEMBER' USING ERRCODE = '42501';
  END IF;

  UPDATE public.room_members rm
     SET left_at         = GREATEST(pg_catalog.now(), rm.joined_at),
         role            = 'member',
         last_in_room_at = NULL
   WHERE rm.room_id = p_room_id
     AND rm.user_id = v_uid;

  UPDATE public.room_invitations ri
     SET status = 'revoked', responded_at = pg_catalog.now()
   WHERE ri.room_id = p_room_id
     AND ri.inviter_id = v_uid
     AND ri.status = 'pending';

  IF v_role = 'owner' THEN
    v_new_owner := public.handoff_room_ownership(p_room_id);

    IF v_new_owner IS NULL THEN
      RETURN public.delete_room_and_notify(
        p_room_id, 'מנהל/ת החדר עזב/ה, ולכן החדר וכל התוכן שלו נמחקו.');
    END IF;

    INSERT INTO public.notifications (user_id, type, actor_id, course_id, room_id, title, body)
    VALUES (
      v_new_owner, 'system', v_uid, v_room.course_id, p_room_id,
      pg_catalog.left('ניהול החדר „' || v_room.name || '” עבר אליך', 200),
      'מנהל/ת החדר עזב/ה. עכשיו החדר בניהולך.'
    );
  END IF;

  RETURN pg_catalog.jsonb_build_object('room_deleted', false);
END;
$$;


-- -----------------------------------------------------------------------------
-- delete_room(p_room_id): the current owner only, in any room status.
-- -----------------------------------------------------------------------------
CREATE FUNCTION public.delete_room(p_room_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
VOLATILE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_uid uuid := public.require_active_caller();
BEGIN
  PERFORM 1 FROM public.rooms r WHERE r.id = p_room_id FOR UPDATE;

  IF NOT public.is_room_owner(p_room_id) THEN
    RAISE EXCEPTION 'NOT_ROOM_OWNER' USING ERRCODE = '42501';
  END IF;

  RETURN public.delete_room_and_notify(
    p_room_id, 'מנהל/ת החדר מחק/ה את החדר וכל התוכן שלו.');
END;
$$;

REVOKE ALL ON FUNCTION public.delete_room(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.delete_room(uuid) TO authenticated;


-- -----------------------------------------------------------------------------
-- In-room presence. The room screen reports every 45 seconds and clears the
-- value on the way out; a value older than 150 seconds counts as gone, which
-- covers crashes and lost connections.
-- -----------------------------------------------------------------------------
ALTER TABLE public.room_members ADD COLUMN last_in_room_at timestamptz;

CREATE FUNCTION public.touch_room_presence(p_room_id uuid, p_leaving boolean DEFAULT false)
RETURNS void
LANGUAGE plpgsql
VOLATILE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_uid uuid := public.require_active_caller();
BEGIN
  UPDATE public.room_members rm
     SET last_in_room_at = CASE WHEN p_leaving THEN NULL ELSE pg_catalog.now() END
   WHERE rm.room_id = p_room_id
     AND rm.user_id = v_uid
     AND rm.left_at IS NULL;
END;
$$;

REVOKE ALL ON FUNCTION public.touch_room_presence(uuid, boolean) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.touch_room_presence(uuid, boolean) TO authenticated;


-- -----------------------------------------------------------------------------
-- list_open_rooms: same columns. created_by / creator_* now describe the
-- current owner; online_members counts members inside the room.
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.list_open_rooms(p_course_ids uuid[])
RETURNS TABLE (
  room_id         uuid,
  course_id       uuid,
  name            text,
  topic           text,
  created_by      uuid,
  creator_name    text,
  member_count    bigint,
  is_member       boolean,
  last_message_at timestamptz,
  created_at      timestamptz,
  creator_avatar  text,
  online_members  bigint
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT r.id,
         r.course_id,
         r.name,
         r.topic,
         p.id,
         p.full_name,
         (SELECT pg_catalog.count(*) FROM public.room_members rm
           WHERE rm.room_id = r.id AND rm.left_at IS NULL),
         EXISTS (SELECT 1 FROM public.room_members rm
                  WHERE rm.room_id = r.id AND rm.user_id = auth.uid() AND rm.left_at IS NULL),
         r.last_message_at,
         r.created_at,
         p.avatar_url,
         (SELECT pg_catalog.count(*) FROM public.room_members rm
           WHERE rm.room_id = r.id
             AND rm.left_at IS NULL
             AND rm.user_id IS DISTINCT FROM auth.uid()
             AND rm.last_in_room_at > pg_catalog.now() - interval '150 seconds')
    FROM public.rooms r
    JOIN public.profiles p ON p.id = COALESCE(
           (SELECT o.user_id FROM public.room_members o
             WHERE o.room_id = r.id AND o.role = 'owner' AND o.left_at IS NULL),
           r.created_by)
   WHERE r.course_id = ANY (p_course_ids)
     AND r.is_open
     AND r.status = 'active'
     AND public.is_enrolled_in_course(r.course_id)
   ORDER BY COALESCE(r.last_message_at, r.created_at) DESC;
$$;
