-- Store the rule checks still failing at submit with the build sheet (#118).
--
-- Cross-field rules (#26) with severity "review" (QP reviews the numbers) or
-- "warning" (guidance) never block a submit. QP needs to see which ones the
-- client went past, so the server sends them to submit_form_and_clear_draft
-- and they are kept on the row. They are computed on the server from the
-- validated answers, never taken from the client.
--
-- Each entry: { ruleId, key, severity, message, section, action? }.

ALTER TABLE build_sheets
  ADD COLUMN IF NOT EXISTS rule_warnings JSONB NOT NULL DEFAULT '[]'::jsonb;

COMMENT ON COLUMN build_sheets.rule_warnings IS
  'Rule checks that do not block (severity review or warning) still failing when the build sheet was submitted, computed on the server.';

DROP FUNCTION IF EXISTS submit_form_and_clear_draft(UUID, UUID, JSONB, JSONB, INTEGER);
CREATE FUNCTION submit_form_and_clear_draft(
  p_form_schema_id UUID,
  p_user_id UUID,
  p_form_data JSONB,
  p_module_revisions JSONB DEFAULT NULL,
  p_flow_version INTEGER DEFAULT NULL,
  p_rule_warnings JSONB DEFAULT '[]'::jsonb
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
    document_number, document_revision, rule_warnings
  )
  VALUES (
    p_form_schema_id, p_user_id, p_form_data, 'submitted',
    p_module_revisions, p_flow_version,
    v_document_number, v_document_revision, COALESCE(p_rule_warnings, '[]'::jsonb)
  )
  RETURNING id INTO v_submission_id;

  DELETE FROM form_drafts
  WHERE form_id = p_form_schema_id AND user_id = p_user_id;

  RETURN v_submission_id;
END;
$$ LANGUAGE plpgsql SET search_path = public;

COMMENT ON FUNCTION submit_form_and_clear_draft(UUID, UUID, JSONB, JSONB, INTEGER, JSONB) IS
  'Insert a submitted build sheet, snapshot the form schema document number and revision, record flow pins and rule warnings when given, and delete the submitter draft in one transaction.';
