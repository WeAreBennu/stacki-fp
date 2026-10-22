-- Add document number and revision to form schemas (Issue #124)
--
-- These are real columns on form_schemas (not inside the schema JSONB), so
-- the existing form_schema_versions history trigger and RPC pick them up
-- automatically as part of each snapshot.

ALTER TABLE form_schemas
  ADD COLUMN document_number TEXT,
  ADD COLUMN document_revision TEXT;

ALTER TABLE form_schemas
  ADD CONSTRAINT form_schemas_document_number_length
    CHECK (char_length(btrim(document_number)) BETWEEN 1 AND 50),
  ADD CONSTRAINT form_schemas_document_revision_length
    CHECK (char_length(btrim(document_revision)) BETWEEN 1 AND 10),
  ADD CONSTRAINT form_schemas_document_revision_requires_number
    CHECK (document_revision IS NULL OR document_number IS NOT NULL);

COMMENT ON COLUMN form_schemas.document_number IS 'QP document number for this form (e.g. FM-1234)';
COMMENT ON COLUMN form_schemas.document_revision IS 'QP document revision letter/code for this form (e.g. A)';

-- form_schema_versions already has a column named "revision" that is the
-- per-form revision NUMBER for version history itself (1, 2, 3, ...). The
-- QP document revision snapshot is stored here as document_revision, which
-- is a distinct concept (a text revision letter/code on the document itself,
-- not the history counter).
ALTER TABLE form_schema_versions
  ADD COLUMN document_number TEXT,
  ADD COLUMN document_revision TEXT;

ALTER TABLE form_schema_versions
  ADD CONSTRAINT form_schema_versions_document_number_length
    CHECK (char_length(btrim(document_number)) BETWEEN 1 AND 50),
  ADD CONSTRAINT form_schema_versions_document_revision_length
    CHECK (char_length(btrim(document_revision)) BETWEEN 1 AND 10),
  ADD CONSTRAINT form_schema_versions_document_revision_requires_number
    CHECK (document_revision IS NULL OR document_number IS NOT NULL);

COMMENT ON COLUMN form_schema_versions.document_number IS 'Snapshot of form_schemas.document_number at this revision';
COMMENT ON COLUMN form_schema_versions.document_revision IS 'Snapshot of form_schemas.document_revision at this revision (distinct from form_schema_versions.revision, the version history counter)';

-- Re-create the creation trigger function and the update RPC (both defined
-- in 20260927120000_create_form_schema_versions.sql) so new snapshots carry
-- document_number/document_revision too.
CREATE OR REPLACE FUNCTION record_form_schema_creation()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO form_schema_versions (form_schema_id, revision, name, description, version, schema, document_number, document_revision, edited_by, edit_reason)
  VALUES (NEW.id, 1, NEW.name, NEW.description, NEW.version, NEW.schema, NEW.document_number, NEW.document_revision, NEW.created_by, 'Created');
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- p_document_number/p_document_revision have no default: every caller must
-- pass the document fields explicitly (even as NULL) so a rollback or other
-- caller that forgets them fails loudly with a function signature error
-- instead of silently clearing form_schemas.document_number/document_revision.
CREATE OR REPLACE FUNCTION update_form_schema_with_version(
  p_id UUID,
  p_name TEXT,
  p_description TEXT,
  p_version INTEGER,
  p_schema JSONB,
  p_edited_by UUID,
  p_edit_reason TEXT,
  p_document_number TEXT,
  p_document_revision TEXT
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
      document_revision = p_document_revision
  WHERE id = p_id AND deleted_at IS NULL
  RETURNING * INTO updated;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'form schema % not found', p_id USING ERRCODE = 'P0002';
  END IF;

  SELECT COALESCE(MAX(revision), 0) + 1 INTO next_revision
  FROM form_schema_versions
  WHERE form_schema_id = p_id;

  INSERT INTO form_schema_versions (form_schema_id, revision, name, description, version, schema, document_number, document_revision, edited_by, edit_reason)
  VALUES (p_id, next_revision, p_name, p_description, p_version, p_schema, p_document_number, p_document_revision, p_edited_by, p_edit_reason);

  RETURN updated;
END;
$$ LANGUAGE plpgsql;

REVOKE ALL ON FUNCTION update_form_schema_with_version(UUID, TEXT, TEXT, INTEGER, JSONB, UUID, TEXT, TEXT, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION update_form_schema_with_version(UUID, TEXT, TEXT, INTEGER, JSONB, UUID, TEXT, TEXT, TEXT) TO service_role;

-- The old 7-arg signature is now shadowed by the 9-arg version above (both
-- can coexist in Postgres via overloading), but nothing should call it any
-- more; drop it explicitly so there is exactly one signature in use.
DROP FUNCTION IF EXISTS update_form_schema_with_version(UUID, TEXT, TEXT, INTEGER, JSONB, UUID, TEXT);
