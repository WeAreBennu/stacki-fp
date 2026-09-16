-- Create form_drafts table
-- Per-user draft autosave for in-progress form submissions (Issue #33)
-- Part of Milestone 3: Multi-Step Forms & Form Builder

CREATE TABLE IF NOT EXISTS form_drafts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  form_id UUID NOT NULL REFERENCES form_schemas(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  current_step INTEGER NOT NULL DEFAULT 0,
  completed_steps INTEGER[] NOT NULL DEFAULT '{}',
  data JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_saved_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  UNIQUE (form_id, user_id)
);

-- Create indexes for common queries
CREATE INDEX idx_form_drafts_user_id ON form_drafts(user_id);
CREATE INDEX idx_form_drafts_form_id ON form_drafts(form_id);

-- Enable Row Level Security
ALTER TABLE form_drafts ENABLE ROW LEVEL SECURITY;

-- Keep updated_at and last_saved_at current on every write
CREATE OR REPLACE FUNCTION update_form_drafts_saved_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  NEW.last_saved_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_form_drafts_timestamps
  BEFORE UPDATE ON form_drafts
  FOR EACH ROW
  EXECUTE FUNCTION update_form_drafts_saved_at();

-- Add comments for documentation
COMMENT ON TABLE form_drafts IS 'One in-progress draft per (form, user); autosaved as the user fills out a multi-step form';
COMMENT ON COLUMN form_drafts.current_step IS 'Index of the step the user is currently on';
COMMENT ON COLUMN form_drafts.completed_steps IS 'Indexes of steps the user has completed';
COMMENT ON COLUMN form_drafts.data IS 'JSONB keyed by step_id, then field_id -> value';
