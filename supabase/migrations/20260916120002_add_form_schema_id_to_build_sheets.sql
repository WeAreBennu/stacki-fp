-- Link submissions back to the form schema they were submitted against
-- src/lib/forms/formService.ts#submitForm already writes this column
-- Part of Milestone 3: Multi-Step Forms & Form Builder

ALTER TABLE build_sheets
  ADD COLUMN IF NOT EXISTS form_schema_id UUID REFERENCES form_schemas(id);

CREATE INDEX IF NOT EXISTS idx_build_sheets_form_schema_id ON build_sheets(form_schema_id);

COMMENT ON COLUMN build_sheets.form_schema_id IS 'Form schema this submission was created from (references form_schemas.id)';
