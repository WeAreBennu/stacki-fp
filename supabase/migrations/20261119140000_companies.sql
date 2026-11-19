-- Client companies (#198).
--
-- A company was only the free-text profiles.company_name of each user. It is
-- now a row in `companies` with its addresses and contact details, and each
-- profile points at one through profiles.company_id. Every existing spelling
-- of a company name (trimmed, case-insensitive) becomes one company; its
-- display name is the spelling most profiles used (ties: the earliest).
-- profiles.company_name is then dropped: nothing reads it any more.
--
-- Access:
--   - admins and developers (staff) read every company;
--   - only admins insert, update or delete, as only admins manage users;
--   - a client reads only their own company.
-- A user cannot change their own company_id: profiles_update_own lets a user
-- update their own row, so a trigger refuses a company change from anyone
-- signed in who is not an admin. The app writes through the server (service
-- role) and records every change in audit_log.
--
-- Text limits are mirrored by src/lib/companies/limits.ts (checked by
-- tests/unit/migrations/companiesMigration.test.ts).

CREATE TABLE IF NOT EXISTS public.companies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  slug text NOT NULL,
  billing_line1 text,
  billing_line2 text,
  billing_city text,
  billing_region text,
  billing_postal_code text,
  billing_country text,
  shipping_line1 text,
  shipping_line2 text,
  shipping_city text,
  shipping_region text,
  shipping_postal_code text,
  shipping_country text,
  main_phone text,
  contact_email text,
  notes text,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT companies_slug_unique UNIQUE (slug),
  CONSTRAINT companies_slug_format CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' AND char_length(slug) <= 90),
  CONSTRAINT companies_name_trimmed CHECK (name = btrim(name)),
  CONSTRAINT companies_name_length CHECK (char_length(name) BETWEEN 1 AND 200),
  CONSTRAINT companies_billing_line1_length CHECK (char_length(billing_line1) BETWEEN 1 AND 200),
  CONSTRAINT companies_billing_line2_length CHECK (char_length(billing_line2) BETWEEN 1 AND 200),
  CONSTRAINT companies_billing_city_length CHECK (char_length(billing_city) BETWEEN 1 AND 100),
  CONSTRAINT companies_billing_region_length CHECK (char_length(billing_region) BETWEEN 1 AND 100),
  CONSTRAINT companies_billing_postal_code_length CHECK (char_length(billing_postal_code) BETWEEN 1 AND 20),
  CONSTRAINT companies_billing_country_length CHECK (char_length(billing_country) BETWEEN 1 AND 100),
  CONSTRAINT companies_shipping_line1_length CHECK (char_length(shipping_line1) BETWEEN 1 AND 200),
  CONSTRAINT companies_shipping_line2_length CHECK (char_length(shipping_line2) BETWEEN 1 AND 200),
  CONSTRAINT companies_shipping_city_length CHECK (char_length(shipping_city) BETWEEN 1 AND 100),
  CONSTRAINT companies_shipping_region_length CHECK (char_length(shipping_region) BETWEEN 1 AND 100),
  CONSTRAINT companies_shipping_postal_code_length CHECK (char_length(shipping_postal_code) BETWEEN 1 AND 20),
  CONSTRAINT companies_shipping_country_length CHECK (char_length(shipping_country) BETWEEN 1 AND 100),
  CONSTRAINT companies_main_phone_length CHECK (char_length(main_phone) BETWEEN 1 AND 50),
  CONSTRAINT companies_contact_email_length CHECK (char_length(contact_email) BETWEEN 1 AND 255),
  CONSTRAINT companies_contact_email_format CHECK (contact_email ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'),
  CONSTRAINT companies_notes_length CHECK (char_length(notes) BETWEEN 1 AND 2000)
);

-- One company per name, whatever the case: "Acme Inc" and "ACME INC" clash.
CREATE UNIQUE INDEX IF NOT EXISTS companies_name_unique_ci ON public.companies (lower(name));
CREATE INDEX IF NOT EXISTS idx_companies_is_active ON public.companies (is_active);

DROP TRIGGER IF EXISTS update_companies_updated_at ON public.companies;
CREATE TRIGGER update_companies_updated_at
  BEFORE UPDATE ON public.companies
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

COMMENT ON TABLE public.companies IS 'Client companies with their addresses and contact details (#198)';
COMMENT ON COLUMN public.companies.slug IS 'URL slug: /admin/companies/<slug>. Set at creation, stable across renames.';
COMMENT ON COLUMN public.companies.is_active IS 'False = deactivated: hidden from pickers, records kept';

-- Each profile's company.
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS company_id uuid REFERENCES public.companies(id) ON DELETE RESTRICT;
CREATE INDEX IF NOT EXISTS idx_profiles_company_id ON public.profiles (company_id) WHERE company_id IS NOT NULL;
COMMENT ON COLUMN public.profiles.company_id IS 'The user''s company; set by an admin, never by the user';

-- Backfill: one company per distinct trimmed, case-insensitive company_name.
DO $backfill$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'profiles' AND column_name = 'company_name'
  ) THEN
    RETURN;
  END IF;

  WITH spellings AS (
    SELECT lower(btrim(company_name)) AS key, btrim(company_name) AS spelling,
           count(*) AS uses, min(created_at) AS first_seen
    FROM public.profiles
    WHERE btrim(coalesce(company_name, '')) <> ''
    GROUP BY 1, 2
  ),
  -- The most used spelling names the company; it dates from its first user.
  chosen AS (
    SELECT DISTINCT ON (key) key, spelling, min(first_seen) OVER (PARTITION BY key) AS first_seen
    FROM spellings
    ORDER BY key, uses DESC, first_seen, spelling
  ),
  slugged AS (
    SELECT spelling, first_seen, key,
      coalesce(nullif(rtrim(left(trim(both '-' FROM lower(regexp_replace(spelling, '[^a-zA-Z0-9]+', '-', 'g'))), 80), '-'), ''), 'company') AS base
    FROM chosen
  ),
  numbered AS (
    SELECT *, row_number() OVER (PARTITION BY base ORDER BY first_seen, key) AS n FROM slugged
  )
  INSERT INTO public.companies (name, slug, created_at, updated_at)
  SELECT spelling, CASE WHEN n = 1 THEN base ELSE base || '-' || n END, first_seen, first_seen
  FROM numbered
  ON CONFLICT DO NOTHING;

  UPDATE public.profiles p
  SET company_id = c.id
  FROM public.companies c
  WHERE p.company_id IS NULL
    AND btrim(coalesce(p.company_name, '')) <> ''
    AND lower(btrim(p.company_name)) = lower(c.name);
END
$backfill$;

-- Every reader and writer now uses company_id.
DROP INDEX IF EXISTS public.idx_profiles_company;
ALTER TABLE public.profiles DROP COLUMN IF EXISTS company_name;

-- A user may update their own profile row (profiles_update_own), but only an
-- admin may move a user to another company. The service role (current_user
-- is not authenticated/anon) is unaffected.
CREATE OR REPLACE FUNCTION public.protect_profile_company()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  IF current_user IN ('authenticated', 'anon')
     AND NEW.company_id IS DISTINCT FROM OLD.company_id
     AND public.get_user_role(auth.uid()) IS DISTINCT FROM 'admin' THEN
    RAISE EXCEPTION 'Only an admin can change a user''s company' USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS protect_profile_company ON public.profiles;
CREATE TRIGGER protect_profile_company
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.protect_profile_company();

-- The caller's own company id, for the client read policy. Answers only about
-- the caller (like get_user_role): NULL for any other id or an inactive user.
CREATE OR REPLACE FUNCTION public.get_user_company_id(user_uuid uuid)
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT p.company_id
  FROM public.profiles p
  WHERE p.id = user_uuid
    AND user_uuid = auth.uid()
    AND p.is_active = true;
$$;

-- Same grants as get_user_role (20261118120000): policies are TO authenticated.
REVOKE EXECUTE ON FUNCTION public.get_user_company_id(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_user_company_id(uuid) TO authenticated, service_role;

-- RLS
ALTER TABLE public.companies ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.companies FROM anon;

DROP POLICY IF EXISTS "companies_select_staff" ON public.companies;
CREATE POLICY "companies_select_staff"
  ON public.companies FOR SELECT
  TO authenticated
  USING (public.get_user_role(auth.uid()) IN ('admin', 'developer'));

DROP POLICY IF EXISTS "companies_select_own" ON public.companies;
CREATE POLICY "companies_select_own"
  ON public.companies FOR SELECT
  TO authenticated
  USING (id = public.get_user_company_id(auth.uid()));

DROP POLICY IF EXISTS "companies_insert_admin" ON public.companies;
CREATE POLICY "companies_insert_admin"
  ON public.companies FOR INSERT
  TO authenticated
  WITH CHECK (public.get_user_role(auth.uid()) = 'admin');

DROP POLICY IF EXISTS "companies_update_admin" ON public.companies;
CREATE POLICY "companies_update_admin"
  ON public.companies FOR UPDATE
  TO authenticated
  USING (public.get_user_role(auth.uid()) = 'admin')
  WITH CHECK (public.get_user_role(auth.uid()) = 'admin');

DROP POLICY IF EXISTS "companies_delete_admin" ON public.companies;
CREATE POLICY "companies_delete_admin"
  ON public.companies FOR DELETE
  TO authenticated
  USING (public.get_user_role(auth.uid()) = 'admin');
