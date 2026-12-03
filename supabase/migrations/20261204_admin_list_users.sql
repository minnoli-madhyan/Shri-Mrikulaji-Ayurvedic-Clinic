-- supabase/migrations/20261204_admin_list_users.sql
--
-- Admin → "Sign-ups" tab: everyone who created an account, with contact details and
-- what they have done on the site (bookings, orders, Prakriti reports).
--
-- Read-only and admin-only. Adds one function; changes no table and deletes nothing.
-- Safe to run again (CREATE OR REPLACE).
--
-- Note: the e-mail lives in auth.users, which the browser cannot read directly,
-- hence a SECURITY DEFINER function that first checks public.is_admin().

CREATE OR REPLACE FUNCTION public.admin_list_users(
  p_limit  INT  DEFAULT 50,
  p_offset INT  DEFAULT 0,
  p_search TEXT DEFAULT NULL
)
RETURNS TABLE (
  id               UUID,
  full_name        TEXT,
  phone            TEXT,
  email            TEXT,
  role             TEXT,
  created_at       TIMESTAMPTZ,
  last_sign_in_at  TIMESTAMPTZ,
  email_confirmed  BOOLEAN,
  appointments     BIGINT,
  orders           BIGINT,
  prakriti_reports BIGINT,
  total_count      BIGINT
)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public, auth AS $$
#variable_conflict use_column
DECLARE
  v_q   TEXT := NULLIF(btrim(COALESCE(p_search, '')), '');
  v_pat TEXT;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Only an admin can list sign-ups' USING ERRCODE = 'insufficient_privilege';
  END IF;

  IF v_q IS NOT NULL THEN
    v_pat := '%' || replace(replace(replace(left(v_q, 100), '\', '\\'), '%', '\%'), '_', '\_') || '%';
  END IF;

  RETURN QUERY
    SELECT u.id,
           p.full_name,
           p.phone,
           u.email::TEXT,
           COALESCE(p.role, 'patient'),
           u.created_at,
           u.last_sign_in_at,
           (u.email_confirmed_at IS NOT NULL),
           (SELECT count(*) FROM public.appointments a     WHERE a.patient_id = u.id),
           (SELECT count(*) FROM public.orders o           WHERE o.user_id    = u.id),
           (SELECT count(*) FROM public.prakriti_reports r WHERE r.user_id    = u.id),
           count(*) OVER ()
      FROM auth.users u
      LEFT JOIN public.profiles p ON p.id = u.id
     WHERE u.deleted_at IS NULL
       AND (v_pat IS NULL
            OR p.full_name ILIKE v_pat
            OR p.phone     ILIKE v_pat
            OR u.email     ILIKE v_pat)
     ORDER BY u.created_at DESC
     LIMIT  LEAST(GREATEST(COALESCE(p_limit, 50), 1), 1000)
     OFFSET GREATEST(COALESCE(p_offset, 0), 0);
END;
$$;
REVOKE ALL ON FUNCTION public.admin_list_users(INT, INT, TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.admin_list_users(INT, INT, TEXT) FROM anon;
GRANT EXECUTE ON FUNCTION public.admin_list_users(INT, INT, TEXT) TO authenticated;
