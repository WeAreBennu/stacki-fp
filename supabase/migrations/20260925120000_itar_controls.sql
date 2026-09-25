-- ITAR controls for confidential form fields
--
-- A form field can be marked confidential (form_schemas.schema JSON,
-- "confidential": true). The server encrypts those values (AES-256-GCM, key
-- outside Supabase) before they are stored, so the database only holds
-- ciphertext. This migration adds the access side:
--
-- 1. profiles.us_person_verified: set by an admin through the server API
--    (audited). Nobody can change it through a direct Supabase call, not even
--    for their own row.
-- 2. build_sheets.itar_controlled: set at submit when the form has a
--    confidential field. It can never be switched off once set.
-- 3. RLS: a controlled submission, its version history and its audit entries
--    are only visible to its submitter and to verified US persons.
-- 4. app_settings: admin-editable marking text shown on controlled output.
-- 5. audit_log accepts VIEW, so reads of controlled data are logged.

-- 1. US person verification -------------------------------------------------
ALTER TABLE profiles
  ADD COLUMN us_person_verified BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN us_person_verified_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
  ADD COLUMN us_person_verified_at TIMESTAMPTZ;

COMMENT ON COLUMN profiles.us_person_verified IS
  'Admin-verified US person (22 CFR 120.62). Required to view ITAR controlled submissions of other users.';

CREATE OR REPLACE FUNCTION is_us_person(user_uuid UUID)
RETURNS BOOLEAN AS $$
  SELECT COALESCE(
    (SELECT us_person_verified FROM profiles WHERE id = user_uuid AND is_active = true),
    false
  );
$$ LANGUAGE SQL STABLE SECURITY DEFINER;

-- Direct Supabase calls carry the caller's JWT (auth.uid() is set). The
-- server API uses the service role, where auth.uid() is NULL, and writes
-- an audit entry for every change.
CREATE OR REPLACE FUNCTION guard_us_person_columns()
RETURNS TRIGGER AS $$
BEGIN
  IF auth.uid() IS NOT NULL AND (
    NEW.us_person_verified IS DISTINCT FROM OLD.us_person_verified
    OR NEW.us_person_verified_by IS DISTINCT FROM OLD.us_person_verified_by
    OR NEW.us_person_verified_at IS DISTINCT FROM OLD.us_person_verified_at
  ) THEN
    RAISE EXCEPTION 'US person verification can only be changed by an admin through the portal';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER guard_us_person_columns
  BEFORE UPDATE ON profiles
  FOR EACH ROW
  EXECUTE FUNCTION guard_us_person_columns();

-- 2. Controlled submissions -------------------------------------------------
ALTER TABLE build_sheets ADD COLUMN itar_controlled BOOLEAN NOT NULL DEFAULT false;
CREATE INDEX idx_build_sheets_itar_controlled ON build_sheets(itar_controlled);

CREATE OR REPLACE FUNCTION keep_itar_controlled()
RETURNS TRIGGER AS $$
BEGIN
  IF OLD.itar_controlled AND NOT NEW.itar_controlled THEN
    RAISE EXCEPTION 'An ITAR controlled submission cannot be uncontrolled';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER keep_itar_controlled
  BEFORE UPDATE ON build_sheets
  FOR EACH ROW
  EXECUTE FUNCTION keep_itar_controlled();

DROP FUNCTION IF EXISTS submit_form_and_clear_draft(UUID, UUID, JSONB);
CREATE FUNCTION submit_form_and_clear_draft(
  p_form_schema_id UUID,
  p_user_id UUID,
  p_form_data JSONB,
  p_itar_controlled BOOLEAN DEFAULT false
) RETURNS UUID AS $$
DECLARE
  v_submission_id UUID;
BEGIN
  INSERT INTO build_sheets (form_schema_id, user_id, form_data, status, itar_controlled)
  VALUES (p_form_schema_id, p_user_id, p_form_data, 'submitted', p_itar_controlled)
  RETURNING id INTO v_submission_id;

  DELETE FROM form_drafts
  WHERE form_id = p_form_schema_id AND user_id = p_user_id;

  RETURN v_submission_id;
END;
$$ LANGUAGE plpgsql;

-- 3. RLS: staff need US person verification for controlled rows ----------
DROP POLICY IF EXISTS "build_sheets_select_all_admin" ON build_sheets;
CREATE POLICY "build_sheets_select_all_admin"
  ON build_sheets FOR SELECT
  TO authenticated
  USING (
    get_user_role(auth.uid()) IN ('admin', 'developer')
    AND (NOT itar_controlled OR is_us_person(auth.uid()))
  );

DROP POLICY IF EXISTS "build_sheets_update_admin" ON build_sheets;
CREATE POLICY "build_sheets_update_admin"
  ON build_sheets FOR UPDATE
  TO authenticated
  USING (
    get_user_role(auth.uid()) IN ('admin', 'developer')
    AND (NOT itar_controlled OR is_us_person(auth.uid()))
  )
  WITH CHECK (
    get_user_role(auth.uid()) IN ('admin', 'developer')
    AND (NOT itar_controlled OR is_us_person(auth.uid()))
  );

DROP POLICY IF EXISTS "build_sheets_delete_admin" ON build_sheets;
CREATE POLICY "build_sheets_delete_admin"
  ON build_sheets FOR DELETE
  TO authenticated
  USING (
    get_user_role(auth.uid()) IN ('admin', 'developer')
    AND (NOT itar_controlled OR is_us_person(auth.uid()))
  );

DROP POLICY IF EXISTS "submission_versions_select_all_admin" ON submission_versions;
CREATE POLICY "submission_versions_select_all_admin"
  ON submission_versions FOR SELECT
  TO authenticated
  USING (
    get_user_role(auth.uid()) IN ('admin', 'developer')
    AND (
      is_us_person(auth.uid())
      OR submission_id IN (SELECT id FROM build_sheets WHERE NOT itar_controlled)
    )
  );

ALTER TABLE audit_log ADD COLUMN itar_controlled BOOLEAN NOT NULL DEFAULT false;

DROP POLICY IF EXISTS "audit_log_select_admin" ON audit_log;
CREATE POLICY "audit_log_select_admin"
  ON audit_log FOR SELECT
  TO authenticated
  USING (
    get_user_role(auth.uid()) IN ('admin', 'developer')
    AND (NOT itar_controlled OR is_us_person(auth.uid()))
  );

-- 5. Log reads of controlled data -----------------------------------------
ALTER TABLE audit_log DROP CONSTRAINT IF EXISTS audit_log_action_check;
ALTER TABLE audit_log ADD CONSTRAINT audit_log_action_check
  CHECK (action IN ('INSERT', 'UPDATE', 'DELETE', 'VIEW'));

-- 4. Admin-editable settings (marking text) --------------------------------
CREATE TABLE app_settings (
  key TEXT PRIMARY KEY CHECK (key ~ '^[a-z_]+$'),
  value TEXT NOT NULL CHECK (char_length(value) BETWEEN 1 AND 4000),
  updated_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE app_settings ENABLE ROW LEVEL SECURITY;

-- Read by any active signed-in user; written only by the server API
-- (service role, admin-only route, audited). No write policies on purpose.
CREATE POLICY "app_settings_select_active"
  ON app_settings FOR SELECT
  TO authenticated
  USING (is_active_user(auth.uid()));

INSERT INTO app_settings (key, value) VALUES (
  'itar_marking',
  'WARNING: This document contains technical data whose export is restricted by the Arms Export Control Act (Title 22, U.S.C., Sec. 2751, et seq.) and the International Traffic in Arms Regulations (ITAR, 22 CFR 120-130). Export, release or disclosure to foreign persons without prior authorization from the U.S. Department of State is prohibited. Violations are subject to severe criminal penalties.'
);
