-- Each company's clients, managed from the company page (#199).
--
-- 1. companies.main_contact_id: the company's main contact, one of its own
--    users. A trigger refuses a main contact from another company (or none),
--    and when the main contact leaves the company (unlinked, moved, deleted)
--    it is cleared. The app audits both changes (resource type company).
-- 2. build_sheets.company_id: the company a submission was made for. Set when
--    the row is inserted, from the submitter's company at that moment, and
--    never changed afterwards: moving a user to another company keeps their
--    past submissions under the company they were submitted for. Existing
--    rows are backfilled from the submitter's current company.
-- 3. company_members(company): a company's users with their last sign-in
--    (auth.users), for the company page. Service role only.
--
-- RLS: companies and build_sheets keep their row policies; the new columns
-- are read with the rows (admins and developers every row, a client their own
-- company and their own submissions). Clients cannot write either table
-- (companies_*_admin, 20261029120000), and company_id on build_sheets is
-- immutable for everyone, the service role included.

ALTER TABLE public.companies
  ADD COLUMN IF NOT EXISTS main_contact_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS idx_companies_main_contact_id ON public.companies (main_contact_id) WHERE main_contact_id IS NOT NULL;
COMMENT ON COLUMN public.companies.main_contact_id IS 'The company''s main contact, one of its users (#199); prefills the header contact of new build sheets';

CREATE OR REPLACE FUNCTION public.check_company_main_contact()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  IF NEW.main_contact_id IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM public.profiles p WHERE p.id = NEW.main_contact_id AND p.company_id = NEW.id
  ) THEN
    RAISE EXCEPTION 'The main contact must be a user of the company' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS check_company_main_contact ON public.companies;
CREATE TRIGGER check_company_main_contact
  BEFORE INSERT OR UPDATE OF main_contact_id ON public.companies
  FOR EACH ROW EXECUTE FUNCTION public.check_company_main_contact();

-- A main contact who leaves their company is no longer its main contact.
CREATE OR REPLACE FUNCTION public.clear_departed_main_contact()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  UPDATE public.companies
  SET main_contact_id = NULL
  WHERE main_contact_id = NEW.id AND id IS DISTINCT FROM NEW.company_id;
  RETURN NEW;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.clear_departed_main_contact() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS clear_departed_main_contact ON public.profiles;
CREATE TRIGGER clear_departed_main_contact
  AFTER UPDATE OF company_id ON public.profiles
  FOR EACH ROW
  WHEN (OLD.company_id IS DISTINCT FROM NEW.company_id)
  EXECUTE FUNCTION public.clear_departed_main_contact();

-- The company a submission was made for.
ALTER TABLE public.build_sheets
  ADD COLUMN IF NOT EXISTS company_id uuid REFERENCES public.companies(id) ON DELETE RESTRICT;
CREATE INDEX IF NOT EXISTS idx_build_sheets_company_id ON public.build_sheets (company_id) WHERE company_id IS NOT NULL;
COMMENT ON COLUMN public.build_sheets.company_id IS 'The submitter''s company when the row was created (#199); never changed afterwards';

UPDATE public.build_sheets b
SET company_id = p.company_id
FROM public.profiles p
WHERE p.id = b.user_id AND b.company_id IS NULL AND p.company_id IS NOT NULL;

CREATE OR REPLACE FUNCTION public.build_sheet_company()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.company_id IS NULL THEN
      SELECT p.company_id INTO NEW.company_id FROM public.profiles p WHERE p.id = NEW.user_id;
    END IF;
  ELSIF NEW.company_id IS DISTINCT FROM OLD.company_id THEN
    RAISE EXCEPTION 'A submission stays under the company it was submitted for' USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.build_sheet_company() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS build_sheet_company ON public.build_sheets;
CREATE TRIGGER build_sheet_company
  BEFORE INSERT OR UPDATE OF company_id ON public.build_sheets
  FOR EACH ROW EXECUTE FUNCTION public.build_sheet_company();

-- A company's users for its page, with when each last signed in.
CREATE OR REPLACE FUNCTION public.company_members(target_company uuid)
RETURNS TABLE (
  id uuid,
  email text,
  first_name text,
  last_name text,
  role text,
  is_active boolean,
  last_sign_in_at timestamptz
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT p.id, p.email, p.first_name, p.last_name, p.role::text, p.is_active, u.last_sign_in_at
  FROM public.profiles p
  LEFT JOIN auth.users u ON u.id = p.id
  WHERE p.company_id = target_company
  ORDER BY lower(coalesce(nullif(btrim(concat_ws(' ', p.first_name, p.last_name)), ''), p.email));
$$;
REVOKE EXECUTE ON FUNCTION public.company_members(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.company_members(uuid) TO service_role;
