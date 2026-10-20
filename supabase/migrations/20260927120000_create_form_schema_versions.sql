-- Version history for form schemas (Issue #33)
--
-- Every saved state of a form is kept as a numbered revision:
--   - revision 1 is written by a trigger when the form is created
--   - each update and each rollback writes the next revision, in the same
--     transaction as the change (update_form_schema_with_version below)
-- Rows are immutable. Only the service role (the API) writes them.

CREATE TABLE IF NOT EXISTS form_schema_versions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  form_schema_id UUID NOT NULL REFERENCES form_schemas(id) ON DELETE CASCADE,
  revision INTEGER NOT NULL CHECK (revision > 0),
  name TEXT NOT NULL,
  description TEXT,
  version INTEGER NOT NULL,
  schema JSONB NOT NULL,
  edited_by UUID NOT NULL REFERENCES profiles(id),
  edit_reason TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (form_schema_id, revision)
);

ALTER TABLE form_schema_versions ENABLE ROW LEVEL SECURITY;

-- Only QP team (developer) members can read the history. There is no
-- insert, update or delete policy: writes go through the service role.
CREATE POLICY "form_schema_versions_select_developer"
  ON form_schema_versions FOR SELECT
  TO authenticated
  USING (get_user_role(auth.uid()) = 'developer');

-- Immutable history. Updates are always refused (same guard as
-- submission_versions and audit_log).
CREATE TRIGGER prevent_form_schema_versions_update
  BEFORE UPDATE ON form_schema_versions
  FOR EACH ROW
  EXECUTE FUNCTION prevent_audit_log_modification();

-- Deletes are refused, with one exception. A form's history is removed only
-- when the form itself is hard-deleted (ON DELETE CASCADE, used by QA
-- cleanup). The cascade runs after the parent row is gone, so the parent
-- lookup below finds nothing. Deleting a version row directly while its
-- form still exists is always refused.
CREATE OR REPLACE FUNCTION prevent_form_schema_version_delete()
RETURNS TRIGGER AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM form_schemas WHERE id = OLD.form_schema_id) THEN
    RETURN OLD;
  END IF;
  RAISE EXCEPTION 'form_schema_versions is append-only';
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER prevent_form_schema_versions_delete
  BEFORE DELETE ON form_schema_versions
  FOR EACH ROW
  EXECUTE FUNCTION prevent_form_schema_version_delete();

COMMENT ON TABLE form_schema_versions IS 'Immutable revision history of form schemas; one row per saved state';
COMMENT ON COLUMN form_schema_versions.revision IS 'Per-form revision number, 1 at creation, +1 on every update or rollback';
COMMENT ON COLUMN form_schema_versions.version IS 'Snapshot of form_schemas.version (the author-facing form version)';
COMMENT ON COLUMN form_schema_versions.edit_reason IS 'Why the revision was made';

-- Revision 1 for every new form, in the same transaction as the insert.
CREATE OR REPLACE FUNCTION record_form_schema_creation()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO form_schema_versions (form_schema_id, revision, name, description, version, schema, edited_by, edit_reason)
  VALUES (NEW.id, 1, NEW.name, NEW.description, NEW.version, NEW.schema, NEW.created_by, 'Created');
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER form_schemas_record_creation
  AFTER INSERT ON form_schemas
  FOR EACH ROW
  EXECUTE FUNCTION record_form_schema_creation();

-- Forms that exist before this migration get revision 1 from their current state.
INSERT INTO form_schema_versions (form_schema_id, revision, name, description, version, schema, edited_by, edit_reason)
SELECT f.id, 1, f.name, f.description, f.version, f.schema, f.created_by, 'Backfilled (before version history)'
FROM form_schemas f
WHERE NOT EXISTS (
  SELECT 1 FROM form_schema_versions v WHERE v.form_schema_id = f.id
);

-- Update a form and record its new state as the next revision, atomically.
-- Called only by the API (service role) after the role check; the revision
-- number is computed under the form row lock so concurrent updates cannot
-- collide on (form_schema_id, revision).
CREATE OR REPLACE FUNCTION update_form_schema_with_version(
  p_id UUID,
  p_name TEXT,
  p_description TEXT,
  p_version INTEGER,
  p_schema JSONB,
  p_edited_by UUID,
  p_edit_reason TEXT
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
      schema = p_schema
  WHERE id = p_id AND deleted_at IS NULL
  RETURNING * INTO updated;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'form schema % not found', p_id USING ERRCODE = 'P0002';
  END IF;

  SELECT COALESCE(MAX(revision), 0) + 1 INTO next_revision
  FROM form_schema_versions
  WHERE form_schema_id = p_id;

  INSERT INTO form_schema_versions (form_schema_id, revision, name, description, version, schema, edited_by, edit_reason)
  VALUES (p_id, next_revision, p_name, p_description, p_version, p_schema, p_edited_by, p_edit_reason);

  RETURN updated;
END;
$$ LANGUAGE plpgsql;

-- SQL functions are executable by PUBLIC by default, which would let the anon
-- or authenticated key bypass the API role checks. Service role only.
REVOKE ALL ON FUNCTION update_form_schema_with_version(UUID, TEXT, TEXT, INTEGER, JSONB, UUID, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION update_form_schema_with_version(UUID, TEXT, TEXT, INTEGER, JSONB, UUID, TEXT) TO service_role;
