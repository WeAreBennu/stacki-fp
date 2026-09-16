-- Create form_schemas table
-- Backing store for the visual form builder (Issue #33)
-- Part of Milestone 3: Multi-Step Forms & Form Builder

CREATE TABLE IF NOT EXISTS form_schemas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  version INTEGER NOT NULL DEFAULT 1,
  schema JSONB NOT NULL,
  created_by UUID NOT NULL REFERENCES profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ
);

-- Create indexes for common queries
CREATE INDEX idx_form_schemas_deleted_at ON form_schemas(deleted_at);
CREATE INDEX idx_form_schemas_created_at ON form_schemas(created_at DESC);
CREATE INDEX idx_form_schemas_created_by ON form_schemas(created_by);

-- Enable Row Level Security
ALTER TABLE form_schemas ENABLE ROW LEVEL SECURITY;

-- Keep updated_at current on every write
CREATE TRIGGER update_form_schemas_updated_at
  BEFORE UPDATE ON form_schemas
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Add comments for documentation
COMMENT ON TABLE form_schemas IS 'Form builder schemas: multi-step form definitions with fields, validation, and conditional logic';
COMMENT ON COLUMN form_schemas.schema IS 'JSONB containing the form''s steps (see FormStep/FormField types in src/lib/forms/types.ts)';
COMMENT ON COLUMN form_schemas.created_by IS 'Developer who created the schema (references profiles.id)';
COMMENT ON COLUMN form_schemas.deleted_at IS 'Soft delete timestamp; null means active';
