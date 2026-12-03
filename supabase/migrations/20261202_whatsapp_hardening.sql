-- supabase/migrations/20261202_whatsapp_hardening.sql
--
-- Fixes from the 2026-12-02 audit. Run once in the Supabase SQL editor (or `supabase db push`),
-- AFTER 20261202_guest_booking_limits.sql. Then redeploy the edge functions:
--   supabase functions deploy send-whatsapp
--   supabase functions deploy appointment-reminders
--
--   1. One clinic alert per booking / order (admin_alerted_at), used by send-whatsapp
--   2. Admin-only RPC to link a doctor profile to a login by e-mail (also grants the role)
--   3. Hourly pg_cron job for appointment reminders
--   4. Doctors may only change an appointment's status (no rewriting patient details)

-- ── 1. Alert bookkeeping ─────────────────────────────────────────────────────
ALTER TABLE public.appointments ADD COLUMN IF NOT EXISTS admin_alerted_at TIMESTAMPTZ;
ALTER TABLE public.orders       ADD COLUMN IF NOT EXISTS admin_alerted_at TIMESTAMPTZ;

-- Clients must not pre-fill this column (it would only suppress the alert, but keep it server-owned)
CREATE OR REPLACE FUNCTION public.strip_admin_alerted_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  IF COALESCE(NULLIF(current_setting('request.jwt.claims', true), '')::json ->> 'role', '') <> 'service_role' THEN
    NEW.admin_alerted_at := NULL;
  END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS strip_admin_alerted_at ON public.appointments;
CREATE TRIGGER strip_admin_alerted_at BEFORE INSERT ON public.appointments
  FOR EACH ROW EXECUTE FUNCTION public.strip_admin_alerted_at();
DROP TRIGGER IF EXISTS strip_admin_alerted_at ON public.orders;
CREATE TRIGGER strip_admin_alerted_at BEFORE INSERT ON public.orders
  FOR EACH ROW EXECUTE FUNCTION public.strip_admin_alerted_at();

-- ── 2. Link a doctor profile to a login (admin only) ─────────────────────────
-- The admin types the doctor's login e-mail. The function finds the account,
-- gives it the 'doctor' role (unless it is an admin) and links it to the doctor row.
CREATE OR REPLACE FUNCTION public.admin_link_doctor(p_doctor_id UUID, p_email TEXT)
RETURNS TABLE (user_id UUID, full_name TEXT, email TEXT)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, auth AS $$
DECLARE
  v_user  auth.users%ROWTYPE;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Only an admin can link doctors' USING ERRCODE = 'insufficient_privilege';
  END IF;

  SELECT * INTO v_user FROM auth.users u WHERE lower(u.email) = lower(trim(p_email)) LIMIT 1;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'No account with this e-mail. Ask the doctor to sign up on the website first.'
      USING ERRCODE = 'no_data_found';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.doctors d WHERE d.id = p_doctor_id) THEN
    RAISE EXCEPTION 'Doctor profile not found' USING ERRCODE = 'no_data_found';
  END IF;

  -- One login ↔ one doctor profile
  UPDATE public.doctors SET user_id = NULL WHERE doctors.user_id = v_user.id AND doctors.id <> p_doctor_id;
  UPDATE public.doctors SET user_id = v_user.id WHERE doctors.id = p_doctor_id;

  INSERT INTO public.profiles (id, role) VALUES (v_user.id, 'doctor')
  ON CONFLICT (id) DO UPDATE
    SET role = CASE WHEN public.profiles.role = 'admin' THEN 'admin' ELSE 'doctor' END;

  RETURN QUERY
    SELECT v_user.id, p.full_name, v_user.email::TEXT
      FROM public.profiles p WHERE p.id = v_user.id;
END;
$$;
REVOKE ALL ON FUNCTION public.admin_link_doctor(UUID, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_link_doctor(UUID, TEXT) TO authenticated;

CREATE OR REPLACE FUNCTION public.admin_unlink_doctor(p_doctor_id UUID)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_user UUID;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Only an admin can unlink doctors' USING ERRCODE = 'insufficient_privilege';
  END IF;
  SELECT d.user_id INTO v_user FROM public.doctors d WHERE d.id = p_doctor_id;
  UPDATE public.doctors SET user_id = NULL WHERE id = p_doctor_id;
  -- Drop the doctor role if this login is no longer linked to any doctor
  IF v_user IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.doctors WHERE user_id = v_user) THEN
    UPDATE public.profiles SET role = 'patient' WHERE id = v_user AND role = 'doctor';
  END IF;
END;
$$;
REVOKE ALL ON FUNCTION public.admin_unlink_doctor(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_unlink_doctor(UUID) TO authenticated;

-- ── 3. Doctors: status changes only ──────────────────────────────────────────
-- The old policy had no WITH CHECK, so a doctor could rewrite doctor_name or
-- patient details. Doctors may now only move status / reminder fields.
CREATE OR REPLACE FUNCTION public.doctor_update_guard()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF public.current_role_name() = 'doctor' AND NOT public.is_admin() THEN
    IF NEW.patient_id     IS DISTINCT FROM OLD.patient_id
    OR NEW.patient_name   IS DISTINCT FROM OLD.patient_name
    OR NEW.patient_phone  IS DISTINCT FROM OLD.patient_phone
    OR NEW.patient_email  IS DISTINCT FROM OLD.patient_email
    OR NEW.doctor_name    IS DISTINCT FROM OLD.doctor_name
    OR NEW.date           IS DISTINCT FROM OLD.date
    OR NEW.time_slot      IS DISTINCT FROM OLD.time_slot THEN
      RAISE EXCEPTION 'Doctors can only change the status of an appointment'
        USING ERRCODE = 'insufficient_privilege';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS doctor_update_guard ON public.appointments;
CREATE TRIGGER doctor_update_guard BEFORE UPDATE ON public.appointments
  FOR EACH ROW EXECUTE FUNCTION public.doctor_update_guard();

-- ── 4. Hourly reminder job ───────────────────────────────────────────────────
-- Needs the pg_cron and pg_net extensions (Dashboard → Database → Extensions)
-- and two Vault secrets (Dashboard → Project Settings → Vault):
--   project_url       e.g. https://abcd1234.supabase.co
--   service_role_key  the service_role key (never put it in the frontend)
-- The block below is safe to re-run; it replaces the job if it already exists.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_cron')
     AND EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_net') THEN
    PERFORM cron.unschedule(jobname) FROM cron.job
      WHERE jobname IN ('daily-appointment-reminders', 'hourly-appointment-reminders');
    PERFORM cron.schedule(
      'hourly-appointment-reminders',
      '0 * * * *',
      $job$
        SELECT net.http_post(
          url     := (SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'project_url')
                     || '/functions/v1/appointment-reminders',
          headers := jsonb_build_object(
            'Content-Type',  'application/json',
            'Authorization', 'Bearer ' || (SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'service_role_key')
          ),
          body    := '{}'::jsonb
        );
      $job$
    );
  ELSE
    RAISE NOTICE 'pg_cron / pg_net not enabled: enable them and re-run this block to schedule reminders.';
  END IF;
END $$;
