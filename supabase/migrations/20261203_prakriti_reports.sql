-- supabase/migrations/20261203_prakriti_reports.sql
--
-- Prakriti Check reports in the cloud (v2 of the feature).
--
-- HOW TO RUN (once):
--   Supabase Dashboard → SQL Editor → New query → paste this whole file → Run.
--   (or `supabase db push` if you use the CLI.)
--   Needs 20261028_security_hardening.sql to have been run first (it creates
--   public.is_admin() and public.is_staff()). Safe to run again: every step is
--   idempotent (IF NOT EXISTS / DROP … IF EXISTS / CREATE OR REPLACE).
--
-- What it does:
--   1. Table public.prakriti_reports — one row per finished check, owned by the
--      logged-in patient who gave consent. Summary columns for the dashboard +
--      the full report as JSON.
--   2. Row Level Security:
--        patient   insert own (with consent) · read own · delete own
--        staff     (admin + doctor) read all
--        admin     delete any · update (nobody else can update)
--   3. RPC public.admin_list_prakriti_reports(limit, offset, search) — staff-only,
--      newest first, joins the patient's name/phone (profiles) and e-mail (auth.users).
--   4. RPC public.prakriti_report_patient(report_id) — staff-only, the patient's
--      name / phone / e-mail for the "Patient: …" line on the report page.
--   5. Table public.prakriti_drafts — the logged-in user's unfinished quiz answers
--      (one row per user, owner-only), so progress survives clearing the browser.
--
-- Until this file is run, the website shows "Reports aren't set up on the server
-- yet" at the end of the check and does not show the report.

-- ── 1. Table ────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.prakriti_reports (
  id               UUID        PRIMARY KEY,                      -- the report's own id (report.id)
  user_id          UUID        NOT NULL DEFAULT auth.uid()
                               REFERENCES auth.users (id) ON DELETE CASCADE,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  consent_at       TIMESTAMPTZ NOT NULL,                         -- when the patient ticked the consent box
  profile_name     TEXT,
  prakriti_type    TEXT,
  vikriti_primary  TEXT,
  bmi              NUMERIC(4, 1),
  red_flags        TEXT[]      NOT NULL DEFAULT '{}',
  report           JSONB       NOT NULL,

  CONSTRAINT prakriti_reports_profile_name_len CHECK (profile_name IS NULL OR char_length(profile_name) <= 40),
  CONSTRAINT prakriti_reports_type_valid CHECK (
    prakriti_type IS NULL OR prakriti_type IN
      ('vata', 'pitta', 'kapha', 'vata-pitta', 'pitta-kapha', 'vata-kapha', 'tridosha')
  ),
  CONSTRAINT prakriti_reports_vikriti_valid CHECK (vikriti_primary IS NULL OR vikriti_primary IN ('V', 'P', 'K')),
  CONSTRAINT prakriti_reports_red_flags_len CHECK (cardinality(red_flags) <= 20),
  CONSTRAINT prakriti_reports_report_object CHECK (jsonb_typeof(report) = 'object'),
  CONSTRAINT prakriti_reports_report_size CHECK (pg_column_size(report) < 100000),
  CONSTRAINT prakriti_reports_report_id_match CHECK (report->>'id' = id::text)
);

CREATE INDEX IF NOT EXISTS prakriti_reports_created_at_idx ON public.prakriti_reports (created_at DESC);
CREATE INDEX IF NOT EXISTS prakriti_reports_user_id_idx    ON public.prakriti_reports (user_id);

COMMENT ON TABLE public.prakriti_reports IS
  'Prakriti Check self-assessment reports. Saved only after the logged-in patient consents; visible to the patient and clinic staff.';

-- ── 2. Row Level Security ───────────────────────────────────────────────────
ALTER TABLE public.prakriti_reports ENABLE ROW LEVEL SECURITY;

-- Guests (anon key without a login) get nothing; RLS decides the rest.
REVOKE ALL ON public.prakriti_reports FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.prakriti_reports TO authenticated;

DROP POLICY IF EXISTS "Patients can save their own Prakriti report"   ON public.prakriti_reports;
DROP POLICY IF EXISTS "Patients can view their own Prakriti reports"  ON public.prakriti_reports;
DROP POLICY IF EXISTS "Patients can delete their own Prakriti reports" ON public.prakriti_reports;
DROP POLICY IF EXISTS "Staff can view all Prakriti reports"           ON public.prakriti_reports;
DROP POLICY IF EXISTS "Admins can delete Prakriti reports"            ON public.prakriti_reports;
DROP POLICY IF EXISTS "Admins can update Prakriti reports"            ON public.prakriti_reports;

-- Insert: only for yourself, and only with consent recorded.
CREATE POLICY "Patients can save their own Prakriti report"
  ON public.prakriti_reports FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid() AND consent_at IS NOT NULL);

CREATE POLICY "Patients can view their own Prakriti reports"
  ON public.prakriti_reports FOR SELECT TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Patients can delete their own Prakriti reports"
  ON public.prakriti_reports FOR DELETE TO authenticated
  USING (user_id = auth.uid());

-- Admin + doctor (Vaidya) can read every report.
CREATE POLICY "Staff can view all Prakriti reports"
  ON public.prakriti_reports FOR SELECT TO authenticated
  USING (public.is_staff());

CREATE POLICY "Admins can delete Prakriti reports"
  ON public.prakriti_reports FOR DELETE TO authenticated
  USING (public.is_admin());

-- Nobody but an admin may change a saved report.
CREATE POLICY "Admins can update Prakriti reports"
  ON public.prakriti_reports FOR UPDATE TO authenticated
  USING (public.is_admin()) WITH CHECK (public.is_admin());

-- ── 3. Dashboard list (staff only) ──────────────────────────────────────────
-- Paged, newest first. p_search matches patient name, phone, e-mail or the
-- report's own "name" field (case-insensitive, substring). total_count is the
-- number of matching rows (same on every row) for paging.
DROP FUNCTION IF EXISTS public.admin_list_prakriti_reports(INT, INT, TEXT);
CREATE FUNCTION public.admin_list_prakriti_reports(
  p_limit  INT  DEFAULT 50,
  p_offset INT  DEFAULT 0,
  p_search TEXT DEFAULT NULL
)
RETURNS TABLE (
  id              UUID,
  user_id         UUID,
  created_at      TIMESTAMPTZ,
  consent_at      TIMESTAMPTZ,
  profile_name    TEXT,
  prakriti_type   TEXT,
  vikriti_primary TEXT,
  bmi             NUMERIC,
  red_flags       TEXT[],
  full_name       TEXT,
  phone           TEXT,
  email           TEXT,
  total_count     BIGINT
)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public, auth AS $$
#variable_conflict use_column
DECLARE
  v_q   TEXT := NULLIF(btrim(COALESCE(p_search, '')), '');
  v_pat TEXT;
BEGIN
  IF NOT public.is_staff() THEN
    RAISE EXCEPTION 'Only clinic staff can list Prakriti reports' USING ERRCODE = 'insufficient_privilege';
  END IF;

  IF v_q IS NOT NULL THEN
    -- Treat the search as plain text: escape LIKE wildcards.
    v_pat := '%' || replace(replace(replace(left(v_q, 100), '\', '\\'), '%', '\%'), '_', '\_') || '%';
  END IF;

  RETURN QUERY
    SELECT r.id, r.user_id, r.created_at, r.consent_at, r.profile_name, r.prakriti_type,
           r.vikriti_primary, r.bmi, r.red_flags,
           p.full_name, p.phone, u.email::TEXT,
           count(*) OVER () AS total_count
      FROM public.prakriti_reports r
      LEFT JOIN public.profiles p ON p.id = r.user_id
      LEFT JOIN auth.users      u ON u.id = r.user_id
     WHERE v_pat IS NULL
        OR p.full_name    ILIKE v_pat
        OR p.phone        ILIKE v_pat
        OR u.email        ILIKE v_pat
        OR r.profile_name ILIKE v_pat
     ORDER BY r.created_at DESC
     LIMIT  LEAST(GREATEST(COALESCE(p_limit, 50), 1), 200)
     OFFSET GREATEST(COALESCE(p_offset, 0), 0);
END;
$$;
REVOKE ALL ON FUNCTION public.admin_list_prakriti_reports(INT, INT, TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.admin_list_prakriti_reports(INT, INT, TEXT) FROM anon;
GRANT EXECUTE ON FUNCTION public.admin_list_prakriti_reports(INT, INT, TEXT) TO authenticated;

-- ── 4. Patient line on a report (staff only) ────────────────────────────────
-- Doctors cannot read other people's profiles directly, so the report page asks this.
DROP FUNCTION IF EXISTS public.prakriti_report_patient(UUID);
CREATE FUNCTION public.prakriti_report_patient(p_report_id UUID)
RETURNS TABLE (full_name TEXT, phone TEXT, email TEXT)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public, auth AS $$
BEGIN
  IF NOT public.is_staff() THEN
    RAISE EXCEPTION 'Only clinic staff can see patient details' USING ERRCODE = 'insufficient_privilege';
  END IF;

  RETURN QUERY
    SELECT p.full_name, p.phone, u.email::TEXT
      FROM public.prakriti_reports r
      LEFT JOIN public.profiles p ON p.id = r.user_id
      LEFT JOIN auth.users      u ON u.id = r.user_id
     WHERE r.id = p_report_id;
END;
$$;
REVOKE ALL ON FUNCTION public.prakriti_report_patient(UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.prakriti_report_patient(UUID) FROM anon;
GRANT EXECUTE ON FUNCTION public.prakriti_report_patient(UUID) TO authenticated;

-- ── 5. In-progress quiz answers (drafts) ────────────────────────────────────
-- One draft per logged-in user, so clearing the browser or switching phones does
-- not lose progress. Only the owner can see or change it (no staff access).
CREATE TABLE IF NOT EXISTS public.prakriti_drafts (
  user_id     UUID        PRIMARY KEY DEFAULT auth.uid()
                          REFERENCES auth.users (id) ON DELETE CASCADE,
  screen      TEXT,
  step        INT,
  input       JSONB       NOT NULL,
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now(),

  CONSTRAINT prakriti_drafts_screen_len   CHECK (screen IS NULL OR char_length(screen) < 40),
  CONSTRAINT prakriti_drafts_step_range   CHECK (step IS NULL OR step BETWEEN 1 AND 4),
  CONSTRAINT prakriti_drafts_input_object CHECK (jsonb_typeof(input) = 'object'),
  CONSTRAINT prakriti_drafts_input_size   CHECK (pg_column_size(input) < 50000)
);

ALTER TABLE public.prakriti_drafts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.prakriti_drafts FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.prakriti_drafts TO authenticated;

DROP POLICY IF EXISTS "Owners can view their Prakriti draft"   ON public.prakriti_drafts;
DROP POLICY IF EXISTS "Owners can save their Prakriti draft"   ON public.prakriti_drafts;
DROP POLICY IF EXISTS "Owners can update their Prakriti draft" ON public.prakriti_drafts;
DROP POLICY IF EXISTS "Owners can delete their Prakriti draft" ON public.prakriti_drafts;

CREATE POLICY "Owners can view their Prakriti draft"
  ON public.prakriti_drafts FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "Owners can save their Prakriti draft"
  ON public.prakriti_drafts FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
CREATE POLICY "Owners can update their Prakriti draft"
  ON public.prakriti_drafts FOR UPDATE TO authenticated
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY "Owners can delete their Prakriti draft"
  ON public.prakriti_drafts FOR DELETE TO authenticated USING (user_id = auth.uid());
