-- Update build_sheets table for admin workflow
-- Part of Milestone 2: Admin & Permissions

-- Add new columns for admin review workflow
ALTER TABLE build_sheets
  ADD COLUMN IF NOT EXISTS reviewed_by UUID REFERENCES profiles(id),
  ADD COLUMN IF NOT EXISTS review_notes TEXT;

-- Update status constraint to include new workflow states
ALTER TABLE build_sheets
  DROP CONSTRAINT IF EXISTS build_sheets_status_check;

ALTER TABLE build_sheets
  ADD CONSTRAINT build_sheets_status_check
    CHECK (status IN ('draft', 'submitted', 'under_review', 'approved', 'rejected'));

-- Create index for reviewer queries
CREATE INDEX IF NOT EXISTS idx_build_sheets_reviewed_by ON build_sheets(reviewed_by);

-- Add comments for new columns
COMMENT ON COLUMN build_sheets.reviewed_by IS 'Admin/developer who reviewed the submission';
COMMENT ON COLUMN build_sheets.review_notes IS 'Notes from the reviewer';
