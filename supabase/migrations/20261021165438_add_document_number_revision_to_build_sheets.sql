-- Add document number and form revision to build sheets (Issue #124)
--
-- Snapshotted from the form schema at submission time. Named form_revision
-- (not revision) to avoid colliding with build_sheets.version, the
-- pre-existing optimistic-concurrency token
-- (20260922180000_build_sheets_version_for_optimistic_concurrency.sql).

ALTER TABLE build_sheets
  ADD COLUMN document_number TEXT,
  ADD COLUMN form_revision TEXT;

COMMENT ON COLUMN build_sheets.document_number IS 'Snapshot of the form schema''s document_number at submission time';
COMMENT ON COLUMN build_sheets.form_revision IS 'Snapshot of the form schema''s revision at submission time';

-- Re-create submit_form_and_clear_draft (same 3-arg signature as today, see
-- 20261021120000_remove_itar_controls.sql) so submissions snapshot the form
-- schema's current document_number/revision into the new build_sheets
-- columns. These are read server-side from form_schemas, never accepted as
-- function parameters, so a client cannot spoof the snapshot.
--
-- Once written, a submission's document_number/form_revision must NOT
-- change when the form schema is edited later - that is the whole point of
-- snapshotting: a build sheet always shows the document number/revision
-- that was in effect when it was submitted, not whatever the form looks
-- like today.
DROP FUNCTION IF EXISTS submit_form_and_clear_draft(UUID, UUID, JSONB);
CREATE FUNCTION submit_form_and_clear_draft(
  p_form_schema_id UUID,
  p_user_id UUID,
  p_form_data JSONB
) RETURNS UUID AS $$
DECLARE
  v_submission_id UUID;
  v_document_number TEXT;
  v_revision TEXT;
BEGIN
  SELECT document_number, revision INTO v_document_number, v_revision
  FROM form_schemas
  WHERE id = p_form_schema_id;

  INSERT INTO build_sheets (form_schema_id, user_id, form_data, status, document_number, form_revision)
  VALUES (p_form_schema_id, p_user_id, p_form_data, 'submitted', v_document_number, v_revision)
  RETURNING id INTO v_submission_id;

  DELETE FROM form_drafts
  WHERE form_id = p_form_schema_id AND user_id = p_user_id;

  RETURN v_submission_id;
END;
$$ LANGUAGE plpgsql;

COMMENT ON FUNCTION submit_form_and_clear_draft(UUID, UUID, JSONB) IS
  'Insert a submitted build sheet (snapshotting the form schema''s current document_number/revision into document_number/form_revision) and delete the submitter''s draft in one transaction.';
