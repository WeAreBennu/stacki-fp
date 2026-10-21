-- Add document number and revision to build sheets (Issue #124)
--
-- Snapshotted from the form schema at submission time. Named
-- document_revision (not revision) to avoid colliding with
-- build_sheets.version, the pre-existing optimistic-concurrency token
-- (20260922180000_build_sheets_version_for_optimistic_concurrency.sql).

ALTER TABLE build_sheets
  ADD COLUMN document_number TEXT,
  ADD COLUMN document_revision TEXT;

ALTER TABLE build_sheets
  ADD CONSTRAINT build_sheets_document_number_length
    CHECK (char_length(btrim(document_number)) BETWEEN 1 AND 50),
  ADD CONSTRAINT build_sheets_document_revision_length
    CHECK (char_length(btrim(document_revision)) BETWEEN 1 AND 10),
  ADD CONSTRAINT build_sheets_document_revision_requires_number
    CHECK (document_revision IS NULL OR document_number IS NOT NULL);

COMMENT ON COLUMN build_sheets.document_number IS 'Snapshot of the form schema''s document_number at submission time';
COMMENT ON COLUMN build_sheets.document_revision IS 'Snapshot of the form schema''s document_revision at submission time';

-- A submitted build sheet's document number/revision snapshot must never
-- change after insert. Follows the same pattern as the old
-- keep_itar_controlled trigger (see 20260925120000_itar_controls.sql).
CREATE OR REPLACE FUNCTION keep_document_snapshot_immutable()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.document_number IS DISTINCT FROM OLD.document_number
    OR NEW.document_revision IS DISTINCT FROM OLD.document_revision THEN
    RAISE EXCEPTION 'A build sheet''s document number/revision snapshot cannot be changed after submission';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER keep_document_snapshot
  BEFORE UPDATE ON build_sheets
  FOR EACH ROW
  EXECUTE FUNCTION keep_document_snapshot_immutable();

-- Re-create submit_form_and_clear_draft (same 3-arg signature as today, see
-- 20261021120000_remove_itar_controls.sql) so submissions snapshot the form
-- schema's current document_number/document_revision into the new
-- build_sheets columns. These are read server-side from form_schemas, never
-- accepted as function parameters, so a client cannot spoof the snapshot.
--
-- Once written, a submission's document_number/document_revision must NOT
-- change when the form schema is edited later - that is the whole point of
-- snapshotting: a build sheet always shows the document number/revision
-- that was in effect when it was submitted, not whatever the form looks
-- like today.
--
-- Note this reads form_schemas.document_number/document_revision as they
-- stand AT THE MOMENT OF SUBMISSION, not necessarily the version of the form
-- the client was looking at when they started filling it out. If a developer
-- changes the form's document number mid-fill, a submission made afterward
-- picks up the new value rather than the one shown when the user started.
-- This is a deliberate choice, not an oversight: build sheets are submitted
-- against "the current form," and tying a submission to a specific pinned
-- schema version is out of scope for this issue. It is part of a larger
-- module-revision redesign to be handled separately.
DROP FUNCTION IF EXISTS submit_form_and_clear_draft(UUID, UUID, JSONB);
CREATE FUNCTION submit_form_and_clear_draft(
  p_form_schema_id UUID,
  p_user_id UUID,
  p_form_data JSONB
) RETURNS UUID AS $$
DECLARE
  v_submission_id UUID;
  v_document_number TEXT;
  v_document_revision TEXT;
BEGIN
  SELECT document_number, document_revision INTO v_document_number, v_document_revision
  FROM form_schemas
  WHERE id = p_form_schema_id;

  INSERT INTO build_sheets (form_schema_id, user_id, form_data, status, document_number, document_revision)
  VALUES (p_form_schema_id, p_user_id, p_form_data, 'submitted', v_document_number, v_document_revision)
  RETURNING id INTO v_submission_id;

  DELETE FROM form_drafts
  WHERE form_id = p_form_schema_id AND user_id = p_user_id;

  RETURN v_submission_id;
END;
$$ LANGUAGE plpgsql;

COMMENT ON FUNCTION submit_form_and_clear_draft(UUID, UUID, JSONB) IS
  'Insert a submitted build sheet (snapshotting the form schema''s current document_number/document_revision into document_number/document_revision) and delete the submitter''s draft in one transaction.';
