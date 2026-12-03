-- supabase/migrations/20261202_guest_booking_limits.sql
--
-- The booking page no longer requires login (guests could already insert
-- pending appointments under RLS; only the UI blocked them). This adds
-- server-side limits so guest booking cannot be abused to fill every slot.
--
-- Run once in the Supabase SQL editor (or `supabase db push`).
--   1. Phone must be a plausible Indian/international number (10–15 digits)
--   2. Date must be today .. 60 days ahead
--   3. Max 3 active (pending/confirmed) upcoming appointments per phone number
--   4. Max 5 new bookings per phone number in 24 hours
-- Admins (and the service role / SQL editor) are not limited.

CREATE OR REPLACE FUNCTION public.limit_appointment_insert()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  digits      TEXT;
  active_cnt  INT;
  recent_cnt  INT;
BEGIN
  -- SQL editor (no request JWT), the service role and admins skip the limits
  IF NULLIF(current_setting('request.jwt.claims', true), '') IS NULL
     OR (NULLIF(current_setting('request.jwt.claims', true), '')::json ->> 'role') = 'service_role' THEN
    RETURN NEW;
  END IF;
  IF public.is_admin() THEN
    RETURN NEW;
  END IF;

  digits := regexp_replace(COALESCE(NEW.patient_phone, ''), '\D', '', 'g');
  IF char_length(digits) < 10 OR char_length(digits) > 15 THEN
    RAISE EXCEPTION 'Invalid phone number' USING ERRCODE = 'check_violation';
  END IF;

  IF NEW.date < CURRENT_DATE OR NEW.date > CURRENT_DATE + 60 THEN
    RAISE EXCEPTION 'Appointment date must be within the next 60 days' USING ERRCODE = 'check_violation';
  END IF;

  -- Compare on the last 10 digits so "+91 98…" and "98…" count as the same number
  SELECT count(*) INTO active_cnt
    FROM public.appointments a
   WHERE right(regexp_replace(a.patient_phone, '\D', '', 'g'), 10) = right(digits, 10)
     AND a.status IN ('pending', 'confirmed')
     AND a.date >= CURRENT_DATE;
  IF active_cnt >= 3 THEN
    RAISE EXCEPTION 'Too many upcoming appointments for this phone number' USING ERRCODE = 'check_violation';
  END IF;

  SELECT count(*) INTO recent_cnt
    FROM public.appointments a
   WHERE right(regexp_replace(a.patient_phone, '\D', '', 'g'), 10) = right(digits, 10)
     AND a.created_at > NOW() - INTERVAL '24 hours';
  IF recent_cnt >= 5 THEN
    RAISE EXCEPTION 'Too many bookings from this phone number today' USING ERRCODE = 'check_violation';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS limit_appointment_insert ON public.appointments;
CREATE TRIGGER limit_appointment_insert
  BEFORE INSERT ON public.appointments
  FOR EACH ROW EXECUTE FUNCTION public.limit_appointment_insert();

-- Speeds up the per-phone checks above
CREATE INDEX IF NOT EXISTS idx_appointments_phone_digits
  ON public.appointments ((right(regexp_replace(patient_phone, '\D', '', 'g'), 10)));
