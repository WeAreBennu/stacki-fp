-- Create form_permissions table
-- Tracks which users can access which forms
-- Part of Milestone 2: Admin & Permissions

CREATE TABLE IF NOT EXISTS form_permissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  form_id TEXT NOT NULL,
  granted_by UUID REFERENCES profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, form_id)
);

-- Create indexes for common queries
CREATE INDEX idx_form_permissions_user_id ON form_permissions(user_id);
CREATE INDEX idx_form_permissions_form_id ON form_permissions(form_id);
CREATE INDEX idx_form_permissions_granted_by ON form_permissions(granted_by);

-- Enable Row Level Security
ALTER TABLE form_permissions ENABLE ROW LEVEL SECURITY;

-- Add comments for documentation
COMMENT ON TABLE form_permissions IS 'Tracks which users have access to which forms';
COMMENT ON COLUMN form_permissions.user_id IS 'User who has permission';
COMMENT ON COLUMN form_permissions.form_id IS 'Form identifier (e.g., back-grinding, dicing)';
COMMENT ON COLUMN form_permissions.granted_by IS 'Admin/developer who granted permission';
