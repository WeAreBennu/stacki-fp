-- Build sheet flow composition (sub-project 1): form kinds, revision pins
-- on drafts and submissions, and pins recorded by the atomic submit.

ALTER TABLE form_schemas
  ADD COLUMN IF NOT EXISTS kind TEXT NOT NULL DEFAULT 'form'
  CHECK (kind IN ('form', 'module', 'flow'));

ALTER TABLE form_drafts
  ADD COLUMN IF NOT EXISTS module_revisions JSONB,
  ADD COLUMN IF NOT EXISTS flow_version INTEGER,
  ADD COLUMN IF NOT EXISTS flow_position JSONB;

ALTER TABLE build_sheets
  ADD COLUMN IF NOT EXISTS module_revisions JSONB,
  ADD COLUMN IF NOT EXISTS flow_version INTEGER;

-- Atomic submit with revision pins -----------------------------------------
DROP FUNCTION IF EXISTS submit_form_and_clear_draft(UUID, UUID, JSONB);
CREATE FUNCTION submit_form_and_clear_draft(
  p_form_schema_id UUID,
  p_user_id UUID,
  p_form_data JSONB,
  p_module_revisions JSONB DEFAULT NULL,
  p_flow_version INTEGER DEFAULT NULL
) RETURNS UUID AS $$
DECLARE
  v_submission_id UUID;
BEGIN
  INSERT INTO build_sheets (
    form_schema_id, user_id, form_data, status, module_revisions, flow_version
  )
  VALUES (
    p_form_schema_id, p_user_id, p_form_data, 'submitted',
    p_module_revisions, p_flow_version
  )
  RETURNING id INTO v_submission_id;

  DELETE FROM form_drafts
  WHERE form_id = p_form_schema_id AND user_id = p_user_id;

  RETURN v_submission_id;
END;
$$ LANGUAGE plpgsql;

COMMENT ON FUNCTION submit_form_and_clear_draft(UUID, UUID, JSONB, JSONB, INTEGER) IS
  'Insert a submitted build sheet and delete the submitter''s draft in one transaction. Records flow revision pins when given.';

COMMENT ON COLUMN form_schemas.kind IS
  'Whether the row is an ordinary form, a reusable flow module, or the build sheet flow.';
COMMENT ON COLUMN form_drafts.module_revisions IS
  'Revision of each flow module the draft was started against, keyed by module slug.';
COMMENT ON COLUMN form_drafts.flow_version IS
  'Version of the flow definition the draft was started against.';
COMMENT ON COLUMN form_drafts.flow_position IS
  'Where the customer is in the flow: the current section and step.';
COMMENT ON COLUMN build_sheets.module_revisions IS
  'Revision of each flow module used when the build sheet was submitted, keyed by module slug.';
COMMENT ON COLUMN build_sheets.flow_version IS
  'Version of the flow definition used when the build sheet was submitted.';
