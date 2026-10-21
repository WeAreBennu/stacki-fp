-- Add document number and revision to form schemas (Issue #124)
--
-- These are real columns on form_schemas (not inside the schema JSONB), so
-- the existing form_schema_versions history trigger and RPC pick them up
-- automatically as part of each snapshot.

ALTER TABLE form_schemas
  ADD COLUMN document_number TEXT,
  ADD COLUMN revision TEXT;

COMMENT ON COLUMN form_schemas.document_number IS 'QP document number for this form (e.g. FM-1234)';
COMMENT ON COLUMN form_schemas.revision IS 'QP document revision letter/code for this form (e.g. A)';

-- form_schema_versions already has a column named "revision" that is the
-- per-form revision NUMBER for version history itself (1, 2, 3, ...). To
-- avoid colliding with that pre-existing name, the snapshot of
-- form_schemas.revision is stored here as form_revision instead.
ALTER TABLE form_schema_versions
  ADD COLUMN document_number TEXT,
  ADD COLUMN form_revision TEXT;

COMMENT ON COLUMN form_schema_versions.document_number IS 'Snapshot of form_schemas.document_number at this revision';
COMMENT ON COLUMN form_schema_versions.form_revision IS 'Snapshot of form_schemas.revision at this revision (named form_revision to avoid colliding with the pre-existing form_schema_versions.revision history counter)';

-- Re-create the creation trigger function and the update RPC (both defined
-- in 20260927120000_create_form_schema_versions.sql) so new snapshots carry
-- document_number/form_revision too.
CREATE OR REPLACE FUNCTION record_form_schema_creation()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO form_schema_versions (form_schema_id, revision, name, description, version, schema, document_number, form_revision, edited_by, edit_reason)
  VALUES (NEW.id, 1, NEW.name, NEW.description, NEW.version, NEW.schema, NEW.document_number, NEW.revision, NEW.created_by, 'Created');
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION update_form_schema_with_version(
  p_id UUID,
  p_name TEXT,
  p_description TEXT,
  p_version INTEGER,
  p_schema JSONB,
  p_edited_by UUID,
  p_edit_reason TEXT,
  p_document_number TEXT DEFAULT NULL,
  p_revision TEXT DEFAULT NULL
)
RETURNS form_schemas AS $$
DECLARE
  updated form_schemas;
  next_revision INTEGER;
BEGIN
  UPDATE form_schemas
  SET name = p_name,
      description = p_description,
      version = p_version,
      schema = p_schema,
      document_number = p_document_number,
      revision = p_revision
  WHERE id = p_id AND deleted_at IS NULL
  RETURNING * INTO updated;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'form schema % not found', p_id USING ERRCODE = 'P0002';
  END IF;

  SELECT COALESCE(MAX(revision), 0) + 1 INTO next_revision
  FROM form_schema_versions
  WHERE form_schema_id = p_id;

  INSERT INTO form_schema_versions (form_schema_id, revision, name, description, version, schema, document_number, form_revision, edited_by, edit_reason)
  VALUES (p_id, next_revision, p_name, p_description, p_version, p_schema, p_document_number, p_revision, p_edited_by, p_edit_reason);

  RETURN updated;
END;
$$ LANGUAGE plpgsql;

REVOKE ALL ON FUNCTION update_form_schema_with_version(UUID, TEXT, TEXT, INTEGER, JSONB, UUID, TEXT, TEXT, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION update_form_schema_with_version(UUID, TEXT, TEXT, INTEGER, JSONB, UUID, TEXT, TEXT, TEXT) TO service_role;

-- The old 7-arg signature is now shadowed by the 9-arg version above (both
-- can coexist in Postgres via overloading), but nothing should call it any
-- more; drop it explicitly so there is exactly one signature in use.
DROP FUNCTION IF EXISTS update_form_schema_with_version(UUID, TEXT, TEXT, INTEGER, JSONB, UUID, TEXT);
