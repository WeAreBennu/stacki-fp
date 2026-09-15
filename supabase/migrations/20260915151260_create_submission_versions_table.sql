-- Create submission_versions table
-- Version history when admins edit submissions
-- Part of Milestone 2: Admin & Permissions

CREATE TABLE IF NOT EXISTS submission_versions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  submission_id UUID NOT NULL REFERENCES build_sheets(id) ON DELETE CASCADE,
  edited_by UUID NOT NULL REFERENCES profiles(id),
  edit_reason TEXT NOT NULL,
  old_data JSONB NOT NULL,
  new_data JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Create indexes for common queries
CREATE INDEX idx_submission_versions_submission_id ON submission_versions(submission_id);
CREATE INDEX idx_submission_versions_edited_by ON submission_versions(edited_by);
CREATE INDEX idx_submission_versions_created_at ON submission_versions(created_at DESC);

-- Enable Row Level Security
ALTER TABLE submission_versions ENABLE ROW LEVEL SECURITY;

-- Prevent updates and deletes (immutable version history)
CREATE TRIGGER prevent_submission_versions_update
  BEFORE UPDATE ON submission_versions
  FOR EACH ROW
  EXECUTE FUNCTION prevent_audit_log_modification();

CREATE TRIGGER prevent_submission_versions_delete
  BEFORE DELETE ON submission_versions
  FOR EACH ROW
  EXECUTE FUNCTION prevent_audit_log_modification();

-- Add comments for documentation
COMMENT ON TABLE submission_versions IS 'Immutable version history of submission edits';
COMMENT ON COLUMN submission_versions.submission_id IS 'Build sheet that was edited';
COMMENT ON COLUMN submission_versions.edited_by IS 'Admin/developer who made the edit';
COMMENT ON COLUMN submission_versions.edit_reason IS 'Required reason for the edit';
COMMENT ON COLUMN submission_versions.old_data IS 'Form data before edit';
COMMENT ON COLUMN submission_versions.new_data IS 'Form data after edit';
