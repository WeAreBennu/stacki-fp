-- Person-level contact details on the account (#125).
--
-- A user keeps their own phone and one secondary (proxy) contact on their
-- profile: name, email and phone of someone QP can reach when they are out.
-- A new build sheet draft prefills its header from them
-- (src/lib/flows/headerPrefill.ts). Company name, address and phone are not
-- here: they live on the company (#198).
--
-- Access: the columns follow the profiles row policies, so a client reads
-- only their own row (staff read every profile, as before). Writes go
-- through the server (PUT /api/profile/contact, service role), which records
-- every change in audit_log. A trigger refuses a change to these columns
-- from a signed-in session, so no change can skip the audit.
--
-- Limits and rules are mirrored by src/lib/validation/accountContact.ts
-- (checked by tests/unit/migrations/profileContactMigration.test.ts).
-- Safe to run again: every step checks or replaces what it creates.

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS phone text,
  ADD COLUMN IF NOT EXISTS secondary_contact_name text,
  ADD COLUMN IF NOT EXISTS secondary_contact_email text,
  ADD COLUMN IF NOT EXISTS secondary_contact_phone text;

ALTER TABLE public.profiles
  DROP CONSTRAINT IF EXISTS profiles_phone_length,
  DROP CONSTRAINT IF EXISTS profiles_secondary_contact_name_length,
  DROP CONSTRAINT IF EXISTS profiles_secondary_contact_email_length,
  DROP CONSTRAINT IF EXISTS profiles_secondary_contact_phone_length,
  DROP CONSTRAINT IF EXISTS profiles_secondary_contact_email_format,
  DROP CONSTRAINT IF EXISTS profiles_secondary_contact_pair,
  DROP CONSTRAINT IF EXISTS profiles_secondary_contact_phone_needs_name;

ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_phone_length CHECK (char_length(phone) BETWEEN 1 AND 50),
  ADD CONSTRAINT profiles_secondary_contact_name_length CHECK (char_length(secondary_contact_name) BETWEEN 1 AND 200),
  ADD CONSTRAINT profiles_secondary_contact_email_length CHECK (char_length(secondary_contact_email) BETWEEN 1 AND 255),
  ADD CONSTRAINT profiles_secondary_contact_phone_length CHECK (char_length(secondary_contact_phone) BETWEEN 1 AND 50),
  ADD CONSTRAINT profiles_secondary_contact_email_format CHECK (secondary_contact_email ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'),
  -- A secondary contact has both a name and an email, or neither.
  ADD CONSTRAINT profiles_secondary_contact_pair CHECK ((secondary_contact_name IS NULL) = (secondary_contact_email IS NULL)),
  -- A secondary phone belongs to a named secondary contact.
  ADD CONSTRAINT profiles_secondary_contact_phone_needs_name CHECK (secondary_contact_phone IS NULL OR secondary_contact_name IS NOT NULL);

COMMENT ON COLUMN public.profiles.phone IS 'The user''s own phone; set on My account (#125)';
COMMENT ON COLUMN public.profiles.secondary_contact_name IS 'Secondary (proxy) contact; set on My account (#125)';
COMMENT ON COLUMN public.profiles.secondary_contact_email IS 'Secondary (proxy) contact; set on My account (#125)';
COMMENT ON COLUMN public.profiles.secondary_contact_phone IS 'Secondary (proxy) contact; set on My account (#125)';

-- profiles_update_own lets a user update their own row through the API; these
-- columns change only through the audited server route (service role, whose
-- current_user is not authenticated/anon).
CREATE OR REPLACE FUNCTION public.protect_profile_contact()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  IF current_user IN ('authenticated', 'anon')
     AND (NEW.phone IS DISTINCT FROM OLD.phone
       OR NEW.secondary_contact_name IS DISTINCT FROM OLD.secondary_contact_name
       OR NEW.secondary_contact_email IS DISTINCT FROM OLD.secondary_contact_email
       OR NEW.secondary_contact_phone IS DISTINCT FROM OLD.secondary_contact_phone) THEN
    RAISE EXCEPTION 'Contact details are saved through My account' USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.protect_profile_contact() FROM PUBLIC, anon;

DROP TRIGGER IF EXISTS protect_profile_contact ON public.profiles;
CREATE TRIGGER protect_profile_contact
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.protect_profile_contact();
