-- Create Row Level Security (RLS) policies
-- Placeholder policies for Milestone 1 (basic access)
-- Will be enhanced in Milestone 2 with proper auth integration
-- Part of Milestone 1: Foundation & Infrastructure

-- Build Sheets Policies
-- Milestone 1: Allow all authenticated users (no auth system yet)
-- Milestone 2: Will restrict to user_id = auth.uid()

CREATE POLICY "build_sheets_select_policy"
  ON build_sheets
  FOR SELECT
  USING (true);

CREATE POLICY "build_sheets_insert_policy"
  ON build_sheets
  FOR INSERT
  WITH CHECK (true);

CREATE POLICY "build_sheets_update_policy"
  ON build_sheets
  FOR UPDATE
  USING (true)
  WITH CHECK (true);

CREATE POLICY "build_sheets_delete_policy"
  ON build_sheets
  FOR DELETE
  USING (true);

-- Audit Log Policies
-- Milestone 1: Allow all authenticated users to read
-- Milestone 2: Will restrict based on user roles and resource ownership

CREATE POLICY "audit_log_select_policy"
  ON audit_log
  FOR SELECT
  USING (true);

CREATE POLICY "audit_log_insert_policy"
  ON audit_log
  FOR INSERT
  WITH CHECK (true);

-- Note: UPDATE and DELETE are prevented by triggers (append-only table)

-- Add comments for future reference
COMMENT ON POLICY "build_sheets_select_policy" ON build_sheets IS 'Milestone 1: Allow all. Milestone 2: Restrict to user_id = auth.uid()';
COMMENT ON POLICY "build_sheets_insert_policy" ON build_sheets IS 'Milestone 1: Allow all. Milestone 2: Restrict to user_id = auth.uid()';
COMMENT ON POLICY "build_sheets_update_policy" ON build_sheets IS 'Milestone 1: Allow all. Milestone 2: Restrict to user_id = auth.uid()';
COMMENT ON POLICY "build_sheets_delete_policy" ON build_sheets IS 'Milestone 1: Allow all. Milestone 2: Restrict to user_id = auth.uid()';
COMMENT ON POLICY "audit_log_select_policy" ON audit_log IS 'Milestone 1: Allow all. Milestone 2: Restrict based on roles and ownership';
COMMENT ON POLICY "audit_log_insert_policy" ON audit_log IS 'Milestone 1: Allow all. Milestone 2: System-only inserts via triggers';
