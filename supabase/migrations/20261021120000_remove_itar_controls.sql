-- Remove ITAR controls (undoes 20260925120000_itar_controls.sql)
--
-- ITAR-controlled data is out of scope for this portal. It is not entered
-- here: anyone with ITAR-controlled data sends it to QP separately, outside
-- the portal. So there are no confidential fields, no field encryption, no
-- US person verification and no ITAR marking. The forms show a fixed notice
-- saying so instead.
--
-- Nothing deployed holds encrypted values (2026-10-21), so no data is
-- decrypted here.
--
-- audit_log is append-only (prevent_audit_log_modification), so its rows
-- are left as they are. Its action check keeps allowing 'VIEW' because old
-- read entries may exist; the app no longer writes them.

-- 3. RLS: back to role-only staff access ----------------------------------
DROP POLICY IF EXISTS "build_sheets_select_all_admin" ON build_sheets;
CREATE POLICY "build_sheets_select_all_admin"
  ON build_sheets FOR SELECT
  TO authenticated
  USING (get_user_role(auth.uid()) IN ('admin', 'developer'));

DROP POLICY IF EXISTS "build_sheets_update_admin" ON build_sheets;
CREATE POLICY "build_sheets_update_admin"
  ON build_sheets FOR UPDATE
  TO authenticated
  USING (get_user_role(auth.uid()) IN ('admin', 'developer'))
  WITH CHECK (get_user_role(auth.uid()) IN ('admin', 'developer'));

DROP POLICY IF EXISTS "build_sheets_delete_admin" ON build_sheets;
CREATE POLICY "build_sheets_delete_admin"
  ON build_sheets FOR DELETE
  TO authenticated
  USING (get_user_role(auth.uid()) IN ('admin', 'developer'));

DROP POLICY IF EXISTS "submission_versions_select_all_admin" ON submission_versions;
CREATE POLICY "submission_versions_select_all_admin"
  ON submission_versions FOR SELECT
  TO authenticated
  USING (get_user_role(auth.uid()) IN ('admin', 'developer'));

DROP POLICY IF EXISTS "audit_log_select_admin" ON audit_log;
CREATE POLICY "audit_log_select_admin"
  ON audit_log FOR SELECT
  TO authenticated
  USING (get_user_role(auth.uid()) IN ('admin', 'developer'));

ALTER TABLE audit_log DROP COLUMN IF EXISTS itar_controlled;

-- 2. Controlled submissions -------------------------------------------------
DROP FUNCTION IF EXISTS submit_form_and_clear_draft(UUID, UUID, JSONB, BOOLEAN);
CREATE FUNCTION submit_form_and_clear_draft(
  p_form_schema_id UUID,
  p_user_id UUID,
  p_form_data JSONB
) RETURNS UUID AS $$
DECLARE
  v_submission_id UUID;
BEGIN
  INSERT INTO build_sheets (form_schema_id, user_id, form_data, status)
  VALUES (p_form_schema_id, p_user_id, p_form_data, 'submitted')
  RETURNING id INTO v_submission_id;

  DELETE FROM form_drafts
  WHERE form_id = p_form_schema_id AND user_id = p_user_id;

  RETURN v_submission_id;
END;
$$ LANGUAGE plpgsql;

COMMENT ON FUNCTION submit_form_and_clear_draft(UUID, UUID, JSONB) IS
  'Insert a submitted build sheet and delete the submitter''s draft in one transaction.';

DROP TRIGGER IF EXISTS keep_itar_controlled ON build_sheets;
DROP FUNCTION IF EXISTS keep_itar_controlled();
DROP INDEX IF EXISTS idx_build_sheets_itar_controlled;
ALTER TABLE build_sheets DROP COLUMN IF EXISTS itar_controlled;

-- 1. US person verification -------------------------------------------------
DROP TRIGGER IF EXISTS guard_us_person_columns ON profiles;
DROP FUNCTION IF EXISTS guard_us_person_columns();
DROP FUNCTION IF EXISTS is_us_person(UUID);
ALTER TABLE profiles
  DROP COLUMN IF EXISTS us_person_verified,
  DROP COLUMN IF EXISTS us_person_verified_by,
  DROP COLUMN IF EXISTS us_person_verified_at;

-- 4. Settings: app_settings only ever held the ITAR marking ----------------
DROP TABLE IF EXISTS app_settings;
