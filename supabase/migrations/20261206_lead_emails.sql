-- supabase/migrations/20261206_lead_emails.sql
--
-- E-mail every new lead to the clinic: contact-form messages, appointments and orders.
-- The database sends the mail itself (pg_net → Resend API) right after the row is saved,
-- so the visitor never waits and no extra server is needed.
--
-- Setup (once, by the clinic — never commit the key):
--   1. Create a free account at resend.com with shrimac.70@gmail.com and make an API key.
--   2. Supabase Dashboard → Project Settings → Vault → New secret
--        name:  resend_api_key      value: re_…   (the key)
--      Optional: a secret named lead_email to send leads somewhere else
--      (default shrimac.70@gmail.com).
-- Until resend_api_key exists the triggers do nothing; saving forms is never affected.
--
-- Everything the visitor typed is HTML-escaped before it goes into the e-mail.
-- Additive only: three functions and three AFTER INSERT triggers. Deletes nothing.

CREATE OR REPLACE FUNCTION public.html_escape(t TEXT)
RETURNS TEXT LANGUAGE sql IMMUTABLE AS $$
  SELECT replace(replace(replace(replace(replace(coalesce(t, ''), '&', '&amp;'), '<', '&lt;'), '>', '&gt;'), '"', '&quot;'), '''', '&#39;');
$$;

CREATE OR REPLACE FUNCTION public.send_lead_email(p_subject TEXT, p_rows TEXT[][])
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_key  TEXT;
  v_to   TEXT;
  v_html TEXT := '';
  i      INT;
BEGIN
  SELECT decrypted_secret INTO v_key FROM vault.decrypted_secrets WHERE name = 'resend_api_key' LIMIT 1;
  IF v_key IS NULL OR v_key = '' THEN
    RETURN; -- not set up yet
  END IF;
  SELECT decrypted_secret INTO v_to FROM vault.decrypted_secrets WHERE name = 'lead_email' LIMIT 1;
  v_to := coalesce(nullif(v_to, ''), 'shrimac.70@gmail.com');

  FOR i IN 1 .. coalesce(array_length(p_rows, 1), 0) LOOP
    v_html := v_html || '<tr><td style="padding:6px 12px;font-weight:bold;vertical-align:top;white-space:nowrap">'
      || public.html_escape(p_rows[i][1]) || '</td><td style="padding:6px 12px;white-space:pre-wrap">'
      || public.html_escape(p_rows[i][2]) || '</td></tr>';
  END LOOP;

  PERFORM net.http_post(
    url     := 'https://api.resend.com/emails',
    headers := jsonb_build_object('Authorization', 'Bearer ' || v_key, 'Content-Type', 'application/json'),
    body    := jsonb_build_object(
      'from', 'Shree Mrikula Ji Website <onboarding@resend.dev>',
      'to', jsonb_build_array(v_to),
      'subject', left(p_subject, 150),
      'html', '<div style="font-family:Arial,sans-serif;font-size:15px;color:#1C1A17">'
              || '<h2 style="color:#1E5B3A;margin:0 0 12px">' || public.html_escape(p_subject) || '</h2>'
              || '<table style="border-collapse:collapse;background:#FFFBF2;border:1px solid #ddd">' || v_html || '</table>'
              || '<p style="color:#777;font-size:12px;margin-top:16px">Sent automatically by the clinic website. Open the admin panel for details.</p></div>'
    )
  );
EXCEPTION WHEN OTHERS THEN
  RAISE WARNING 'send_lead_email failed: %', SQLERRM; -- never block the insert
END;
$$;
REVOKE ALL ON FUNCTION public.send_lead_email(TEXT, TEXT[][]) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.send_lead_email(TEXT, TEXT[][]) FROM anon, authenticated;

-- ── Contact-form messages ───────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.lead_email_contact()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM public.send_lead_email(
    'New message: ' || coalesce(NEW.subject, 'Contact form') || ' — ' || coalesce(NEW.name, ''),
    ARRAY[
      ARRAY['Name', coalesce(NEW.name, '')],
      ARRAY['Phone', coalesce(NEW.phone, '')],
      ARRAY['Email', coalesce(NEW.email, '')],
      ARRAY['Subject', coalesce(NEW.subject, '')],
      ARRAY['Message', coalesce(NEW.message, '')]
    ]
  );
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS lead_email_contact ON public.contact_messages;
CREATE TRIGGER lead_email_contact AFTER INSERT ON public.contact_messages
  FOR EACH ROW EXECUTE FUNCTION public.lead_email_contact();

-- ── Appointments ────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.lead_email_appointment()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM public.send_lead_email(
    'New appointment: ' || coalesce(NEW.patient_name, '') || ' — ' || coalesce(NEW.date::TEXT, '') || ' ' || coalesce(NEW.time_slot, ''),
    ARRAY[
      ARRAY['Patient', coalesce(NEW.patient_name, '')],
      ARRAY['Phone', coalesce(NEW.patient_phone, '')],
      ARRAY['Email', coalesce(NEW.patient_email, '')],
      ARRAY['Doctor', coalesce(NEW.doctor_name, '')],
      ARRAY['Date and time', coalesce(NEW.date::TEXT, '') || ' ' || coalesce(NEW.time_slot, '')],
      ARRAY['Type', coalesce(NEW.consult_type, '')],
      ARRAY['Service', coalesce(NEW.service, '')],
      ARRAY['Notes', coalesce(NEW.notes, '')]
    ]
  );
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS lead_email_appointment ON public.appointments;
CREATE TRIGGER lead_email_appointment AFTER INSERT ON public.appointments
  FOR EACH ROW EXECUTE FUNCTION public.lead_email_appointment();

-- ── Orders ──────────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.lead_email_order()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_name  TEXT;
  v_phone TEXT;
BEGIN
  SELECT p.full_name, p.phone INTO v_name, v_phone FROM public.profiles p WHERE p.id = NEW.user_id;
  PERFORM public.send_lead_email(
    'New order: ₹' || coalesce(NEW.total::TEXT, '?') || ' — ' || coalesce(v_name, 'customer'),
    ARRAY[
      ARRAY['Customer', coalesce(v_name, '')],
      ARRAY['Phone', coalesce(v_phone, '')],
      ARRAY['Total', '₹' || coalesce(NEW.total::TEXT, '')],
      ARRAY['Items', coalesce(left(NEW.items::TEXT, 1500), '')],
      ARRAY['Order id', NEW.id::TEXT]
    ]
  );
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS lead_email_order ON public.orders;
CREATE TRIGGER lead_email_order AFTER INSERT ON public.orders
  FOR EACH ROW EXECUTE FUNCTION public.lead_email_order();
