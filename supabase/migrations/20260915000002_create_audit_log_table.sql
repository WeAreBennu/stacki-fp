-- Create audit_log table
-- Immutable audit trail for all data modifications
-- Part of Milestone 1: Foundation & Infrastructure

CREATE TABLE IF NOT EXISTS audit_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID,
  action TEXT NOT NULL CHECK (action IN ('INSERT', 'UPDATE', 'DELETE')),
  resource_type TEXT NOT NULL,
  resource_id UUID,
  old_data JSONB,
  new_data JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Create indexes for common audit queries
CREATE INDEX idx_audit_log_user_id ON audit_log(user_id);
CREATE INDEX idx_audit_log_resource ON audit_log(resource_type, resource_id);
CREATE INDEX idx_audit_log_created_at ON audit_log(created_at DESC);
CREATE INDEX idx_audit_log_action ON audit_log(action);

-- Enable Row Level Security
ALTER TABLE audit_log ENABLE ROW LEVEL SECURITY;

-- Prevent updates and deletes (append-only table)
CREATE OR REPLACE FUNCTION prevent_audit_log_modification()
RETURNS TRIGGER AS $$
BEGIN
  RAISE EXCEPTION 'audit_log is append-only: modifications not allowed';
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER prevent_audit_log_update
  BEFORE UPDATE ON audit_log
  FOR EACH ROW
  EXECUTE FUNCTION prevent_audit_log_modification();

CREATE TRIGGER prevent_audit_log_delete
  BEFORE DELETE ON audit_log
  FOR EACH ROW
  EXECUTE FUNCTION prevent_audit_log_modification();

-- Add comments for documentation
COMMENT ON TABLE audit_log IS 'Immutable audit trail for all data modifications (append-only)';
COMMENT ON COLUMN audit_log.user_id IS 'User who performed the action (references auth.users in Milestone 2)';
COMMENT ON COLUMN audit_log.action IS 'Type of action: INSERT, UPDATE, or DELETE';
COMMENT ON COLUMN audit_log.resource_type IS 'Type of resource modified (e.g., build_sheets)';
COMMENT ON COLUMN audit_log.resource_id IS 'ID of the modified resource';
COMMENT ON COLUMN audit_log.old_data IS 'Previous state before modification (NULL for INSERT)';
COMMENT ON COLUMN audit_log.new_data IS 'New state after modification (NULL for DELETE)';
