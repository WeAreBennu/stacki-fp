-- Atomic form submission + draft cleanup
--
-- Two related gaps found by manual security review (2026-09-21):
--
-- 1. build_sheets.form_id (TEXT NOT NULL) predates form_schemas and was
--    never made nullable. formService.ts's submitForm() only ever sets
--    form_schema_id (the UUID FK added later) - it never set form_id -
--    so every real call to submitForm() has been failing with a
--    not-null constraint violation. Nothing else in the app reads
--    build_sheets.form_id, so it's safe to make optional.
--
-- 2. submitForm() did two separate Supabase calls: INSERT into
--    build_sheets, then a separate DELETE of the user's draft. If the
--    delete failed after the insert had already succeeded, the whole
--    function threw, the caller saw a failure, and a client-side retry
--    could create a duplicate build_sheets row even though the original
--    submission had gone through. Replaced with a single RPC that does
--    both in one transaction - either both happen or neither does.

ALTER TABLE build_sheets ALTER COLUMN form_id DROP NOT NULL;

CREATE OR REPLACE FUNCTION submit_form_and_clear_draft(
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
