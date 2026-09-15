-- Create build_sheets table
-- Stores form submissions with JSONB data for flexible schema
-- Part of Milestone 1: Foundation & Infrastructure

CREATE TABLE IF NOT EXISTS build_sheets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  form_id TEXT NOT NULL,
  form_data JSONB NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('draft', 'submitted')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Create indexes for common queries
CREATE INDEX idx_build_sheets_user_id ON build_sheets(user_id);
CREATE INDEX idx_build_sheets_status ON build_sheets(status);
CREATE INDEX idx_build_sheets_created_at ON build_sheets(created_at DESC);

-- Enable Row Level Security
ALTER TABLE build_sheets ENABLE ROW LEVEL SECURITY;

-- Create updated_at trigger function
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Add trigger to auto-update updated_at
CREATE TRIGGER update_build_sheets_updated_at
  BEFORE UPDATE ON build_sheets
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Add comments for documentation
COMMENT ON TABLE build_sheets IS 'Stores form submissions with flexible JSONB data structure';
COMMENT ON COLUMN build_sheets.user_id IS 'References auth.users (will be added in Milestone 2)';
COMMENT ON COLUMN build_sheets.form_id IS 'Identifier for the form type (e.g., back-grinding, dicing)';
COMMENT ON COLUMN build_sheets.form_data IS 'JSONB storage for flexible form field data';
COMMENT ON COLUMN build_sheets.status IS 'Current status: draft or submitted';
