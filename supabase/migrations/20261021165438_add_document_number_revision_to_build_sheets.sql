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

-- submit_form_and_clear_draft is updated in
-- 20261022130000_snapshot_document_fields_on_submit.sql, which runs after
-- 20261022120000_build_sheet_flow.sql. That flow migration replaces the
-- function, so writing the snapshot into the older 3-arg signature here
-- would be discarded.
