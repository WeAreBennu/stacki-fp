-- Account details a client fills in on first magic-link sign-in
--
-- /auth/signup is no longer a public signup: it is the "complete your
-- account" page for an admin-provisioned client. A client counts as
-- complete once first_name, last_name and company_name are set
-- (src/lib/users/profileCompletion.ts); until then /forms redirects there.
-- Length limits mirror src/lib/validation/accountProfile.ts.

ALTER TABLE profiles
  ADD COLUMN first_name TEXT,
  ADD COLUMN last_name TEXT,
  ADD COLUMN job_title TEXT;

ALTER TABLE profiles
  ADD CONSTRAINT profiles_first_name_length CHECK (char_length(first_name) BETWEEN 1 AND 100),
  ADD CONSTRAINT profiles_last_name_length CHECK (char_length(last_name) BETWEEN 1 AND 100),
  ADD CONSTRAINT profiles_job_title_length CHECK (char_length(job_title) BETWEEN 1 AND 100),
  ADD CONSTRAINT profiles_company_name_length CHECK (char_length(company_name) BETWEEN 1 AND 200);

COMMENT ON COLUMN profiles.first_name IS 'Set by the user on the account page (/auth/signup)';
COMMENT ON COLUMN profiles.last_name IS 'Set by the user on the account page (/auth/signup)';
COMMENT ON COLUMN profiles.job_title IS 'Optional, set by the user on the account page';
