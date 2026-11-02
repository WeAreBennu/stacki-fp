-- Snapshot the QP document number and revision at submit time (Issue #124).
--
-- 20261022120000_build_sheet_flow.sql replaces submit_form_and_clear_draft
-- with a 5-arg function that records module pins. This migration runs after
-- that one and keeps those pins while copying document_number and
-- document_revision from form_schemas. The values are read on the server,
-- never taken from the client.
--
-- Submit reads the form schema as it stands at submission, not a version
-- the client had open when they started. Pinning the document fields to the
-- schema revision the client rendered is out of scope for this issue.

DROP FUNCTION IF EXISTS submit_form_and_clear_draft(UUID, UUID, JSONB, JSONB, INTEGER);
CREATE FUNCTION submit_form_and_clear_draft(
  p_form_schema_id UUID,
  p_user_id UUID,
  p_form_data JSONB,
  p_module_revisions JSONB DEFAULT NULL,
  p_flow_version INTEGER DEFAULT NULL
) RETURNS UUID AS $$
DECLARE
  v_submission_id UUID;
  v_document_number TEXT;
  v_document_revision TEXT;
BEGIN
  SELECT document_number, document_revision
    INTO v_document_number, v_document_revision
  FROM form_schemas
  WHERE id = p_form_schema_id;

  INSERT INTO build_sheets (
    form_schema_id, user_id, form_data, status,
    module_revisions, flow_version,
    document_number, document_revision
  )
  VALUES (
    p_form_schema_id, p_user_id, p_form_data, 'submitted',
    p_module_revisions, p_flow_version,
    v_document_number, v_document_revision
  )
  RETURNING id INTO v_submission_id;

  DELETE FROM form_drafts
  WHERE form_id = p_form_schema_id AND user_id = p_user_id;

  RETURN v_submission_id;
END;
$$ LANGUAGE plpgsql;

COMMENT ON FUNCTION submit_form_and_clear_draft(UUID, UUID, JSONB, JSONB, INTEGER) IS
  'Insert a submitted build sheet, snapshot the form schema document number and revision, record flow pins when given, and delete the submitter draft in one transaction.';
