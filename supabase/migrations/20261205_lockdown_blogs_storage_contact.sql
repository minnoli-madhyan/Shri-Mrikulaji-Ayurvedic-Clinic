-- supabase/migrations/20261205_lockdown_blogs_storage_contact.sql
--
-- Security fixes found in the 2026-12-02 live-database check. Deletes no data.
--
--   1. Blogs: the old policy "Admin full access to blogs" allowed ANY logged-in user
--      (every patient who signs up) to create, edit or delete blog posts.
--      → only admins may write; everyone still reads visible posts.
--   2. Storage: any logged-in user could upload / overwrite / delete files in the
--      product-images and blog-images buckets.
--      → only admins may write; public read stays as it is.
--   3. Contact form: anyone could insert unlimited messages (spam / flooding).
--      → length limits + max 3 messages per e-mail per hour and 20 per hour overall.
--
-- Safe to run again.

-- ── 1. Blogs ────────────────────────────────────────────────────────────────
DROP POLICY IF EXISTS "Admin full access to blogs" ON public.blogs;
DROP POLICY IF EXISTS "Admins manage blogs" ON public.blogs;
CREATE POLICY "Admins manage blogs"
  ON public.blogs FOR ALL TO authenticated
  USING (public.is_admin()) WITH CHECK (public.is_admin());
-- (Admins already see hidden drafts through this policy; visitors keep
--  "Public read visible blogs".)

-- ── 2. Storage buckets ──────────────────────────────────────────────────────
DROP POLICY IF EXISTS "Allow authenticated uploads"       ON storage.objects;
DROP POLICY IF EXISTS "Allow authenticated deletes"       ON storage.objects;
DROP POLICY IF EXISTS "Authenticated upload blog images"  ON storage.objects;
DROP POLICY IF EXISTS "Authenticated update blog images"  ON storage.objects;
DROP POLICY IF EXISTS "Authenticated delete blog images"  ON storage.objects;
DROP POLICY IF EXISTS "Admins upload site images"         ON storage.objects;
DROP POLICY IF EXISTS "Admins update site images"         ON storage.objects;
DROP POLICY IF EXISTS "Admins delete site images"         ON storage.objects;

CREATE POLICY "Admins upload site images"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id IN ('product-images', 'blog-images') AND public.is_admin());
CREATE POLICY "Admins update site images"
  ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id IN ('product-images', 'blog-images') AND public.is_admin())
  WITH CHECK (bucket_id IN ('product-images', 'blog-images') AND public.is_admin());
CREATE POLICY "Admins delete site images"
  ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id IN ('product-images', 'blog-images') AND public.is_admin());
-- "Allow public reads" and "Public read blog images" are left unchanged.

-- ── 3. Contact form limits ──────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.limit_contact_message()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  same_email INT;
  last_hour  INT;
BEGIN
  -- SQL editor / service role / admins are not limited
  IF NULLIF(current_setting('request.jwt.claims', true), '') IS NULL
     OR (NULLIF(current_setting('request.jwt.claims', true), '')::json ->> 'role') = 'service_role'
     OR public.is_admin() THEN
    RETURN NEW;
  END IF;

  IF char_length(COALESCE(NEW.name, '')) NOT BETWEEN 1 AND 100
     OR char_length(COALESCE(NEW.email, '')) NOT BETWEEN 3 AND 254
     OR char_length(COALESCE(NEW.phone, '')) > 20
     OR char_length(COALESCE(NEW.subject, '')) > 200
     OR char_length(COALESCE(NEW.message, '')) NOT BETWEEN 1 AND 5000 THEN
    RAISE EXCEPTION 'Message is empty or too long' USING ERRCODE = 'check_violation';
  END IF;

  SELECT count(*) INTO same_email FROM public.contact_messages m
   WHERE lower(m.email) = lower(NEW.email) AND m.created_at > now() - INTERVAL '1 hour';
  IF same_email >= 3 THEN
    RAISE EXCEPTION 'Too many messages from this e-mail. Please try again later or call the clinic.'
      USING ERRCODE = 'check_violation';
  END IF;

  SELECT count(*) INTO last_hour FROM public.contact_messages m
   WHERE m.created_at > now() - INTERVAL '1 hour';
  IF last_hour >= 20 THEN
    RAISE EXCEPTION 'The contact form is busy. Please try again later or call the clinic.'
      USING ERRCODE = 'check_violation';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS limit_contact_message ON public.contact_messages;
CREATE TRIGGER limit_contact_message
  BEFORE INSERT ON public.contact_messages
  FOR EACH ROW EXECUTE FUNCTION public.limit_contact_message();

CREATE INDEX IF NOT EXISTS idx_contact_messages_created_at ON public.contact_messages (created_at DESC);
