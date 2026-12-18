-- Form analytics schema: completion timestamps on build sheets and a log of
-- server-side submission validation errors.
--
-- Completion timing:
--   submit_form_and_clear_draft captures the submitter draft's created_at
--   before deleting it, storing it in build_sheets.started_at alongside
--   submitted_at = now(). Older rows and submissions created without a saved
--   draft leave started_at null and are excluded from the average duration.
--
-- Validation events:
--   Stores only the form slug, field key and validation message (never the
--   submitted field value). Only the server (service role) reads or writes it;
--   RLS is enabled with no policies for anon or authenticated.

ALTER TABLE public.build_sheets
  ADD COLUMN IF NOT EXISTS started_at timestamptz,
  ADD COLUMN IF NOT EXISTS submitted_at timestamptz;

COMMENT ON COLUMN public.build_sheets.started_at IS
  'When the submitter first saved the draft that became this submission; null when no draft existed or for older rows.';
COMMENT ON COLUMN public.build_sheets.submitted_at IS
  'When the build sheet was submitted; null for drafts and older rows.';

DROP FUNCTION IF EXISTS submit_form_and_clear_draft(UUID, UUID, JSONB, JSONB, INTEGER, JSONB);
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
  v_started_at TIMESTAMPTZ;
BEGIN
  SELECT document_number, document_revision
    INTO v_document_number, v_document_revision
  FROM form_schemas
  WHERE id = p_form_schema_id;

  SELECT created_at
    INTO v_started_at
  FROM form_drafts
  WHERE form_id = p_form_schema_id AND user_id = p_user_id;

  INSERT INTO build_sheets (
    form_schema_id, user_id, form_data, status,
    module_revisions, flow_version,
    document_number, document_revision, rule_warnings,
    started_at, submitted_at
  )
  VALUES (
    p_form_schema_id, p_user_id, p_form_data, 'submitted',
    p_module_revisions, p_flow_version,
    v_document_number, v_document_revision, COALESCE(p_rule_warnings, '[]'::jsonb),
    v_started_at, now()
  )
  RETURNING id INTO v_submission_id;

  DELETE FROM form_drafts
  WHERE form_id = p_form_schema_id AND user_id = p_user_id;

  RETURN v_submission_id;
END;
$$ LANGUAGE plpgsql SET search_path = public;

COMMENT ON FUNCTION submit_form_and_clear_draft(UUID, UUID, JSONB, JSONB, INTEGER, JSONB) IS
  'Insert a submitted build sheet, snapshot document fields and draft start time, record flow pins and rule warnings, and delete the submitter draft in one transaction.';

CREATE TABLE IF NOT EXISTS public.form_validation_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  form_slug text NOT NULL CHECK (char_length(form_slug) BETWEEN 1 AND 120),
  field_key text NOT NULL CHECK (char_length(field_key) BETWEEN 1 AND 200),
  error_message text NOT NULL CHECK (char_length(error_message) BETWEEN 1 AND 500),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_form_validation_events_created_at
  ON public.form_validation_events (created_at DESC);

COMMENT ON TABLE public.form_validation_events IS
  'Server-side validation failures recorded when a submission is rejected. Server (service role) only; no field values are stored.';

ALTER TABLE public.form_validation_events ENABLE ROW LEVEL SECURITY;

-- Kept last so CI waits until the table is created and locked down.
REVOKE ALL ON public.form_validation_events FROM anon, authenticated;
