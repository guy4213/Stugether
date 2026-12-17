-- =============================================================================
-- Early-access leads (Change Request 09.12.2026, SPEC §4.1).
--
-- Signups to the platform are closed until the lawyer's terms and privacy
-- policy are published. The early-access landing page (landing-page.stugether.net)
-- instead collects a lead: full name, email and phone, with a consent box.
-- The leads dashboard (early-access-stats/) shows them next to the funnel.
--
--   early_access_leads        one row per email (stored lower-case). Written only
--                             through submit_early_access_lead(), read only
--                             through early_access_leads(): service_role, behind
--                             /api/early-access/lead and /api/early-access/stats.
--
-- Also: the funnel gets three events for the form (lead_start / lead_ok /
-- lead_error), so track_early_access_event() and its CHECK learn them.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- The funnel events: the form was started, submitted, or failed.
-- -----------------------------------------------------------------------------
ALTER TABLE public.early_access_events DROP CONSTRAINT early_access_events_event_check;
ALTER TABLE public.early_access_events ADD CONSTRAINT early_access_events_event_check
  CHECK (event IN (
    'landing_view', 'landing_scroll', 'landing_cta', 'landing_video', 'landing_faq',
    'signup_view', 'signup_error', 'signup_ok', 'google_click', 'google_ok', 'google_error',
    'lead_start',  -- the visitor began filling in a form; detail: hero / dialog
    'lead_ok',     -- a lead was submitted; detail: new / existing
    'lead_error'   -- the form was rejected; detail: the reason
  ));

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
       'signup_view', 'signup_error', 'signup_ok', 'google_click', 'google_ok', 'google_error',
       'lead_start', 'lead_ok', 'lead_error'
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
-- The leads
-- -----------------------------------------------------------------------------
CREATE TABLE public.early_access_leads (
  id           bigint      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  created_at   timestamptz NOT NULL DEFAULT now(),
  full_name    text        NOT NULL CHECK (pg_catalog.char_length(full_name) BETWEEN 2 AND 120),
  -- Lower-case, so one person is one row.
  email        text        NOT NULL CHECK (pg_catalog.char_length(email) BETWEEN 5 AND 254),
  -- Digits with an optional leading "+" (spaces, dashes and brackets are dropped).
  phone        text        NOT NULL CHECK (phone ~ '^[+]?[0-9]{9,15}$'),
  -- The consent box (terms of use + privacy policy) the visitor ticked, and the
  -- version of the wording it stood for.
  consent_at   timestamptz NOT NULL DEFAULT now(),
  consent_text text        NOT NULL CHECK (pg_catalog.char_length(consent_text) <= 40),
  -- Which form: the one at the top of the page, or the dialog from the offer.
  form         text        CHECK (form IN ('hero', 'dialog')),
  source       text        CHECK (pg_catalog.char_length(source) <= 40),
  visitor_id   text        CHECK (pg_catalog.char_length(visitor_id) <= 64),
  device       text        CHECK (device IN ('mobile', 'tablet', 'desktop'))
);

CREATE UNIQUE INDEX early_access_leads_email_key ON public.early_access_leads (email);
CREATE INDEX early_access_leads_created_at_idx ON public.early_access_leads (created_at);

ALTER TABLE public.early_access_leads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.early_access_leads FORCE ROW LEVEL SECURITY;
REVOKE ALL ON public.early_access_leads FROM PUBLIC, anon, authenticated;

-- -----------------------------------------------------------------------------
-- submit_early_access_lead(...): service_role only — called by
-- /api/early-access/lead, which has already validated the form and dropped
-- bots, so the public anon key can't write leads directly. Returns 'new', or
-- 'existing' when the email is already a lead (nothing changes: someone
-- else's submission never overwrites a lead's name or phone).
--
-- The checks repeat the route's as a backstop. Rate limits against a flood
-- (they cap what a script can write, not who): 5 new leads per visitor per hour
-- and 300 in total per 10 minutes → RATE_LIMITED.
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.submit_early_access_lead(
  p_name         text,
  p_email        text,
  p_phone        text,
  p_consent_text text,
  p_form         text DEFAULT NULL,
  p_source       text DEFAULT NULL,
  p_visitor      text DEFAULT NULL,
  p_device       text DEFAULT NULL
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
    (full_name, email, phone, consent_text, form, source, visitor_id, device)
  VALUES (
    v_name, v_email, v_phone,
    pg_catalog.left(pg_catalog.btrim(p_consent_text), 40),
    CASE WHEN p_form IN ('hero', 'dialog') THEN p_form END,
    public.early_access_token(p_source, 40),
    v_visitor,
    CASE WHEN p_device IN ('mobile', 'tablet', 'desktop') THEN p_device END
  )
  ON CONFLICT (email) DO NOTHING
  RETURNING id INTO v_id;

  RETURN CASE WHEN v_id IS NULL THEN 'existing' ELSE 'new' END;
END;
$$;

REVOKE ALL ON FUNCTION public.submit_early_access_lead(text, text, text, text, text, text, text, text)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.submit_early_access_lead(text, text, text, text, text, text, text, text)
  TO service_role;

-- -----------------------------------------------------------------------------
-- early_access_leads(p_days): the leads dashboard's data, same range rules as
-- early_access_stats (the last N calendar days in Asia/Jerusalem, 1-365; NULL
-- = everything, the daily series up to a year back).
--   total / in_range  all leads ever, and those in the range
--   daily[]           leads per day, zero-filled
--   sources[]         per ?src= ('' = none)
--   forms[]           per form (hero / dialog)
--   leads[]           the leads in the range, newest first (up to 5000): name,
--                     email, phone, source, form, device, created_at, consent_at
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.early_access_leads(p_days int DEFAULT NULL)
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
BEGIN
  IF p_days IS NULL THEN
    SELECT (pg_catalog.min(l.created_at) AT TIME ZONE v_tz)::date
      INTO v_first FROM public.early_access_leads l;
    v_first := GREATEST(COALESCE(v_first, v_today), v_today - 364);
  ELSE
    v_first := v_today - (LEAST(GREATEST(p_days, 1), 365) - 1);
  END IF;
  v_since := v_first::timestamp AT TIME ZONE v_tz;

  RETURN (
    WITH ld AS (
      SELECT * FROM public.early_access_leads l WHERE l.created_at >= v_since
    ),
    days AS (
      SELECT gs::date AS day
        FROM pg_catalog.generate_series(v_first::timestamp, v_today::timestamp, interval '1 day') gs
    )
    SELECT pg_catalog.jsonb_build_object(
      'total',    (SELECT pg_catalog.count(*) FROM public.early_access_leads),
      'in_range', (SELECT pg_catalog.count(*) FROM ld),

      'daily', (
        SELECT pg_catalog.jsonb_agg(
                 pg_catalog.jsonb_build_object('day', days.day, 'leads', COALESCE(c.leads, 0))
                 ORDER BY days.day
               )
          FROM days
          LEFT JOIN (
            SELECT (created_at AT TIME ZONE v_tz)::date AS day, pg_catalog.count(*) AS leads
              FROM ld GROUP BY 1
          ) c ON c.day = days.day
      ),

      'sources', COALESCE((
        SELECT pg_catalog.jsonb_agg(
                 pg_catalog.jsonb_build_object('source', g.source, 'leads', g.leads)
                 ORDER BY g.leads DESC, g.source
               )
          FROM (SELECT COALESCE(source, '') AS source, pg_catalog.count(*) AS leads
                  FROM ld GROUP BY 1) g
      ), '[]'::jsonb),

      'forms', COALESCE((
        SELECT pg_catalog.jsonb_agg(
                 pg_catalog.jsonb_build_object('form', g.form, 'leads', g.leads)
                 ORDER BY g.leads DESC, g.form
               )
          FROM (SELECT COALESCE(form, '') AS form, pg_catalog.count(*) AS leads
                  FROM ld GROUP BY 1) g
      ), '[]'::jsonb),

      'leads', COALESCE((
        SELECT pg_catalog.jsonb_agg(
                 pg_catalog.jsonb_build_object(
                   'created_at', s.created_at,
                   'full_name',  s.full_name,
                   'email',      s.email,
                   'phone',      s.phone,
                   'source',     s.source,
                   'form',       s.form,
                   'device',     s.device,
                   'consent_at', s.consent_at
                 ) ORDER BY s.created_at DESC, s.id DESC
               )
          FROM (SELECT * FROM ld ORDER BY created_at DESC, id DESC LIMIT 5000) s
      ), '[]'::jsonb)
    )
  );
END;
$$;

REVOKE ALL ON FUNCTION public.early_access_leads(int) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.early_access_leads(int) TO service_role;
