-- =============================================================================
-- Early-access tracking (Change Request 07.12.2026, SPEC §4.1).
--
-- Who opens the early-access landing page (landing-page.stugether.net, often
-- from a printed QR code), how far they get, and who actually signs up — for
-- the stats dashboard and for the launch email (3.1.2027).
--
--   early_access_events   anonymous funnel events: page views, scroll depth,
--                         button clicks, signup page views, signup results.
--                         No IP and no cookie: visitor_id is a random id the
--                         page keeps in localStorage; source is the ?src= /
--                         ?utm_source= of the link (e.g. "qr").
--                         Written only through track_early_access_event().
--   early_access_signups  one row per account that signed up through the
--                         early-access flow. Email signups: the auth.users
--                         trigger below (signUp passes early_access in the
--                         user metadata). Google: record_early_access_signup()
--                         from /auth/callback. Removed with the account.
--   early_access_stats()  everything the dashboard shows, including the
--                         registrants' emails. service_role only: the
--                         dashboard reaches it through /api/early-access/stats,
--                         behind a password.
--
-- Nobody can read either table directly (RLS forced, no policies, no grants).
-- =============================================================================

-- Lower-case, trim and keep only [a-z0-9._-]: sources, details, visitor ids
-- and referrer hosts are short tokens, never free text.
CREATE OR REPLACE FUNCTION public.early_access_token(p_value text, p_max int)
RETURNS text
LANGUAGE sql
IMMUTABLE
SET search_path = ''
AS $$
  SELECT NULLIF(
           pg_catalog.left(
             pg_catalog.regexp_replace(
               pg_catalog.lower(pg_catalog.btrim(COALESCE(p_value, ''))), '[^a-z0-9._-]', '', 'g'
             ),
             p_max
           ),
           ''
         );
$$;

REVOKE ALL ON FUNCTION public.early_access_token(text, int) FROM PUBLIC, anon, authenticated;

-- -----------------------------------------------------------------------------
-- Tables
-- -----------------------------------------------------------------------------
CREATE TABLE public.early_access_events (
  id         bigint      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  created_at timestamptz NOT NULL DEFAULT now(),
  event      text        NOT NULL CHECK (event IN (
               'landing_view',   -- the landing page was opened
               'landing_scroll', -- detail: 25 / 50 / 75 / 100 (% of the page)
               'landing_cta',    -- detail: nav / hero (scroll to the offer) / final (to signup)
               'landing_video',  -- the video was played
               'landing_faq',    -- detail: question number
               'signup_view',    -- /signup?early=1 was opened
               'signup_error',   -- detail: terms / an auth error code
               'signup_ok',      -- detail: session / confirm_email / existing_account
               'google_click',   -- "המשך עם Google" on /signup?early=1
               'google_ok',      -- back from Google; detail: new / existing / already
               'google_error'    -- Google sign-in failed or was cancelled
             )),
  detail     text        CHECK (pg_catalog.char_length(detail) <= 40),
  visitor_id text        CHECK (pg_catalog.char_length(visitor_id) <= 64),
  source     text        CHECK (pg_catalog.char_length(source) <= 40),
  device     text        CHECK (device IN ('mobile', 'tablet', 'desktop')),
  referrer   text        CHECK (pg_catalog.char_length(referrer) <= 100)
);

CREATE INDEX early_access_events_created_at_idx ON public.early_access_events (created_at);
CREATE INDEX early_access_events_visitor_idx
  ON public.early_access_events (visitor_id, created_at)
  WHERE visitor_id IS NOT NULL;

CREATE TABLE public.early_access_signups (
  user_id          uuid        PRIMARY KEY REFERENCES auth.users (id) ON DELETE CASCADE,
  created_at       timestamptz NOT NULL DEFAULT now(),
  method           text        NOT NULL CHECK (method IN ('email', 'google')),
  source           text        CHECK (pg_catalog.char_length(source) <= 40),
  visitor_id       text        CHECK (pg_catalog.char_length(visitor_id) <= 64),
  -- The account existed before (signed in with Google from the landing page).
  existing_account boolean     NOT NULL DEFAULT false
);

CREATE INDEX early_access_signups_created_at_idx ON public.early_access_signups (created_at);

ALTER TABLE public.early_access_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.early_access_events FORCE ROW LEVEL SECURITY;
ALTER TABLE public.early_access_signups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.early_access_signups FORCE ROW LEVEL SECURITY;

REVOKE ALL ON public.early_access_events FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.early_access_signups FROM PUBLIC, anon, authenticated;

-- -----------------------------------------------------------------------------
-- track_early_access_event(...): anon + authenticated (the landing page and
-- the signup page post through /api/early-access/track). At most 60 events
-- per visitor per 10 minutes; past that they are dropped silently.
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.track_early_access_event(
  p_event    text,
  p_detail   text DEFAULT NULL,
  p_visitor  text DEFAULT NULL,
  p_source   text DEFAULT NULL,
  p_device   text DEFAULT NULL,
  p_referrer text DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
VOLATILE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_visitor text := public.early_access_token(p_visitor, 64);
BEGIN
  IF p_event IS NULL OR p_event NOT IN (
       'landing_view', 'landing_scroll', 'landing_cta', 'landing_video', 'landing_faq',
       'signup_view', 'signup_error', 'signup_ok', 'google_click', 'google_ok', 'google_error'
     ) THEN
    RAISE EXCEPTION 'INVALID_ARGUMENT' USING ERRCODE = '22023';
  END IF;

  IF v_visitor IS NOT NULL AND (
       SELECT pg_catalog.count(*)
         FROM (
           SELECT 1 FROM public.early_access_events e
            WHERE e.visitor_id = v_visitor
              AND e.created_at > pg_catalog.now() - interval '10 minutes'
            LIMIT 60
         ) recent
     ) >= 60 THEN
    RETURN;
  END IF;

  INSERT INTO public.early_access_events (event, detail, visitor_id, source, device, referrer)
  VALUES (
    p_event,
    public.early_access_token(p_detail, 40),
    v_visitor,
    public.early_access_token(p_source, 40),
    CASE WHEN p_device IN ('mobile', 'tablet', 'desktop') THEN p_device END,
    public.early_access_token(p_referrer, 100)
  );
END;
$$;

REVOKE ALL ON FUNCTION public.track_early_access_event(text, text, text, text, text, text)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.track_early_access_event(text, text, text, text, text, text)
  TO anon, authenticated;

-- -----------------------------------------------------------------------------
-- Email signups: signUp() puts early_access (+ source, visitor) in the user
-- metadata when it comes from /signup?early=1. A tracking failure never
-- blocks the signup itself.
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.record_early_access_email_signup()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF (NEW.raw_user_meta_data ->> 'early_access') = 'true' THEN
    BEGIN
      INSERT INTO public.early_access_signups (user_id, method, source, visitor_id)
      VALUES (
        NEW.id,
        'email',
        public.early_access_token(NEW.raw_user_meta_data ->> 'early_access_source', 40),
        public.early_access_token(NEW.raw_user_meta_data ->> 'early_access_visitor', 64)
      )
      ON CONFLICT (user_id) DO NOTHING;
    EXCEPTION WHEN OTHERS THEN
      NULL;
    END;
  END IF;
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.record_early_access_email_signup() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER on_auth_user_created_early_access
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.record_early_access_email_signup();

-- -----------------------------------------------------------------------------
-- record_early_access_signup(p_method, p_source, p_visitor): the signed-in
-- caller signed up through the early-access flow (Google: /auth/callback with
-- next=/onboarding?early=1). Returns 'new', 'existing' (the account is older
-- than 15 minutes) or 'already' (recorded before; nothing changes).
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.record_early_access_signup(
  p_method  text,
  p_source  text DEFAULT NULL,
  p_visitor text DEFAULT NULL
)
RETURNS text
LANGUAGE plpgsql
VOLATILE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_uid      uuid := auth.uid();
  v_created  timestamptz;
  v_existing boolean;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'NOT_AUTHENTICATED' USING ERRCODE = '42501';
  END IF;
  IF p_method IS NULL OR p_method NOT IN ('email', 'google') THEN
    RAISE EXCEPTION 'INVALID_ARGUMENT' USING ERRCODE = '22023';
  END IF;

  SELECT u.created_at INTO v_created FROM auth.users u WHERE u.id = v_uid;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'NOT_AUTHENTICATED' USING ERRCODE = '42501';
  END IF;
  v_existing := COALESCE(v_created < pg_catalog.now() - interval '15 minutes', false);

  INSERT INTO public.early_access_signups (user_id, method, source, visitor_id, existing_account)
  VALUES (
    v_uid,
    p_method,
    public.early_access_token(p_source, 40),
    public.early_access_token(p_visitor, 64),
    v_existing
  )
  ON CONFLICT (user_id) DO NOTHING;

  IF NOT FOUND THEN
    RETURN 'already';
  END IF;
  RETURN CASE WHEN v_existing THEN 'existing' ELSE 'new' END;
END;
$$;

REVOKE ALL ON FUNCTION public.record_early_access_signup(text, text, text)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.record_early_access_signup(text, text, text) TO authenticated;

-- -----------------------------------------------------------------------------
-- early_access_stats(p_days): the dashboard. p_days = the last N calendar days
-- (Asia/Jerusalem, 1-365); NULL = since the first event (up to a year).
--   funnel      distinct visitors per step + account counts
--   events[]    every (event, detail): total and distinct visitors
--   daily[]     per day, zero-filled
--   sources[]   per ?src= ('' = none), devices[], referrers[] (top 15),
--   hours[]     landing views per hour of day (0-23)
--   signups[]   the registrants, newest first: email, name, method, source,
--               email confirmed, onboarding done, last sign-in
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.early_access_stats(p_days int DEFAULT NULL)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_tz     constant text := 'Asia/Jerusalem';
  v_today  date := (pg_catalog.now() AT TIME ZONE v_tz)::date;
  v_first  date;
  v_since  timestamptz;
  v_result jsonb;
BEGIN
  IF p_days IS NULL THEN
    SELECT LEAST(
             (SELECT (pg_catalog.min(e.created_at) AT TIME ZONE v_tz)::date
                FROM public.early_access_events e),
             (SELECT (pg_catalog.min(s.created_at) AT TIME ZONE v_tz)::date
                FROM public.early_access_signups s)
           )
      INTO v_first;
    v_first := GREATEST(COALESCE(v_first, v_today), v_today - 364);
  ELSE
    v_first := v_today - (LEAST(GREATEST(p_days, 1), 365) - 1);
  END IF;
  v_since := v_first::timestamp AT TIME ZONE v_tz;

  WITH ev AS (
    SELECT e.event, e.detail, e.visitor_id, e.source, e.device, e.referrer,
           (e.created_at AT TIME ZONE v_tz) AS local_at
      FROM public.early_access_events e
     WHERE e.created_at >= v_since
  ),
  su AS (
    SELECT s.user_id, s.created_at, s.method, s.source, s.existing_account,
           u.email::text AS email, u.email_confirmed_at, u.last_sign_in_at,
           p.full_name, p.onboarded_at
      FROM public.early_access_signups s
      JOIN auth.users u ON u.id = s.user_id
      LEFT JOIN public.profiles p ON p.id = s.user_id
     WHERE s.created_at >= v_since
  ),
  days AS (
    SELECT gs::date AS day
      FROM pg_catalog.generate_series(v_first::timestamp, v_today::timestamp, interval '1 day') gs
  ),
  ev_d AS (
    SELECT local_at::date AS day,
           pg_catalog.count(*) FILTER (WHERE event = 'landing_view') AS views,
           pg_catalog.count(DISTINCT visitor_id) FILTER (WHERE event = 'landing_view') AS visitors,
           pg_catalog.count(DISTINCT visitor_id)
             FILTER (WHERE event = 'landing_cta' AND detail = 'final') AS cta,
           pg_catalog.count(DISTINCT visitor_id) FILTER (WHERE event = 'signup_view') AS signup_page,
           pg_catalog.count(*) FILTER (WHERE event IN ('signup_error', 'google_error')) AS errors
      FROM ev
     GROUP BY 1
  ),
  su_d AS (
    SELECT (created_at AT TIME ZONE v_tz)::date AS day,
           pg_catalog.count(*) FILTER (WHERE NOT existing_account) AS signups
      FROM su
     GROUP BY 1
  ),
  src AS (
    SELECT COALESCE(source, '') AS source,
           pg_catalog.count(*) FILTER (WHERE event = 'landing_view') AS views,
           pg_catalog.count(DISTINCT visitor_id) FILTER (WHERE event = 'landing_view') AS visitors,
           pg_catalog.count(DISTINCT visitor_id)
             FILTER (WHERE event = 'landing_cta' AND detail = 'final') AS cta
      FROM ev
     GROUP BY 1
  ),
  su_src AS (
    SELECT COALESCE(source, '') AS source,
           pg_catalog.count(*) FILTER (WHERE NOT existing_account) AS signups
      FROM su
     GROUP BY 1
  )
  SELECT pg_catalog.jsonb_build_object(
    'since', v_first,
    'until', v_today,
    'generated_at', pg_catalog.now(),

    'funnel', (
      SELECT pg_catalog.jsonb_build_object(
        'views',         pg_catalog.count(*) FILTER (WHERE event = 'landing_view'),
        'visitors',      pg_catalog.count(DISTINCT visitor_id) FILTER (WHERE event = 'landing_view'),
        'scrolled_half', pg_catalog.count(DISTINCT visitor_id)
                           FILTER (WHERE event = 'landing_scroll' AND detail IN ('50', '75', '100')),
        'reached_end',   pg_catalog.count(DISTINCT visitor_id)
                           FILTER (WHERE event = 'landing_scroll' AND detail = '100'),
        'cta',           pg_catalog.count(DISTINCT visitor_id)
                           FILTER (WHERE event = 'landing_cta' AND detail = 'final'),
        'signup_page',   pg_catalog.count(DISTINCT visitor_id) FILTER (WHERE event = 'signup_view'),
        'attempted',     pg_catalog.count(DISTINCT visitor_id)
                           FILTER (WHERE event IN ('signup_ok', 'signup_error', 'google_click')),
        'failed',        pg_catalog.count(DISTINCT visitor_id)
                           FILTER (WHERE event IN ('signup_error', 'google_error')),
        'signups',       (SELECT pg_catalog.count(*) FROM su WHERE NOT su.existing_account),
        'existing',      (SELECT pg_catalog.count(*) FROM su WHERE su.existing_account),
        'confirmed',     (SELECT pg_catalog.count(*) FROM su
                           WHERE NOT su.existing_account AND su.email_confirmed_at IS NOT NULL),
        'onboarded',     (SELECT pg_catalog.count(*) FROM su
                           WHERE NOT su.existing_account AND su.onboarded_at IS NOT NULL)
      )
      FROM ev
    ),

    'events', COALESCE((
      SELECT pg_catalog.jsonb_agg(
               pg_catalog.jsonb_build_object(
                 'event', g.event, 'detail', g.detail, 'total', g.total, 'visitors', g.visitors
               ) ORDER BY g.event, g.total DESC, g.detail
             )
        FROM (
          SELECT event, detail, pg_catalog.count(*) AS total,
                 pg_catalog.count(DISTINCT visitor_id) AS visitors
            FROM ev
           GROUP BY event, detail
        ) g
    ), '[]'::jsonb),

    'daily', (
      SELECT pg_catalog.jsonb_agg(
               pg_catalog.jsonb_build_object(
                 'day',         days.day,
                 'views',       COALESCE(ev_d.views, 0),
                 'visitors',    COALESCE(ev_d.visitors, 0),
                 'cta',         COALESCE(ev_d.cta, 0),
                 'signup_page', COALESCE(ev_d.signup_page, 0),
                 'errors',      COALESCE(ev_d.errors, 0),
                 'signups',     COALESCE(su_d.signups, 0)
               ) ORDER BY days.day
             )
        FROM days
        LEFT JOIN ev_d ON ev_d.day = days.day
        LEFT JOIN su_d ON su_d.day = days.day
    ),

    'sources', COALESCE((
      SELECT pg_catalog.jsonb_agg(
               pg_catalog.jsonb_build_object(
                 'source',   COALESCE(src.source, su_src.source),
                 'views',    COALESCE(src.views, 0),
                 'visitors', COALESCE(src.visitors, 0),
                 'cta',      COALESCE(src.cta, 0),
                 'signups',  COALESCE(su_src.signups, 0)
               ) ORDER BY COALESCE(src.visitors, 0) DESC, COALESCE(su_src.signups, 0) DESC
             )
        FROM src
        FULL JOIN su_src ON su_src.source = src.source
    ), '[]'::jsonb),

    'devices', COALESCE((
      SELECT pg_catalog.jsonb_agg(
               pg_catalog.jsonb_build_object('device', g.device, 'views', g.views, 'visitors', g.visitors)
               ORDER BY g.visitors DESC
             )
        FROM (
          SELECT COALESCE(device, '') AS device, pg_catalog.count(*) AS views,
                 pg_catalog.count(DISTINCT visitor_id) AS visitors
            FROM ev
           WHERE event = 'landing_view'
           GROUP BY 1
        ) g
    ), '[]'::jsonb),

    'referrers', COALESCE((
      SELECT pg_catalog.jsonb_agg(
               pg_catalog.jsonb_build_object('referrer', g.referrer, 'views', g.views)
               ORDER BY g.views DESC
             )
        FROM (
          SELECT referrer, pg_catalog.count(*) AS views
            FROM ev
           WHERE event = 'landing_view' AND referrer IS NOT NULL
           GROUP BY referrer
           ORDER BY views DESC
           LIMIT 15
        ) g
    ), '[]'::jsonb),

    'hours', (
      SELECT pg_catalog.jsonb_agg(
               pg_catalog.jsonb_build_object('hour', h.hour, 'views', COALESCE(c.views, 0))
               ORDER BY h.hour
             )
        FROM pg_catalog.generate_series(0, 23) AS h(hour)
        LEFT JOIN (
          SELECT EXTRACT(HOUR FROM local_at)::int AS hour, pg_catalog.count(*) AS views
            FROM ev
           WHERE event = 'landing_view'
           GROUP BY 1
        ) c ON c.hour = h.hour
    ),

    'signups', COALESCE((
      SELECT pg_catalog.jsonb_agg(
               pg_catalog.jsonb_build_object(
                 'created_at',         s.created_at,
                 'email',              s.email,
                 'full_name',          s.full_name,
                 'method',             s.method,
                 'source',             s.source,
                 'existing_account',   s.existing_account,
                 'email_confirmed_at', s.email_confirmed_at,
                 'onboarded_at',       s.onboarded_at,
                 'last_sign_in_at',    s.last_sign_in_at
               ) ORDER BY s.created_at DESC
             )
        FROM (SELECT * FROM su ORDER BY su.created_at DESC LIMIT 5000) s
    ), '[]'::jsonb)
  )
  INTO v_result;

  RETURN v_result;
END;
$$;

REVOKE ALL ON FUNCTION public.early_access_stats(int) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.early_access_stats(int) TO service_role;
