-- Update Row Level Security policies for role-based access
-- Part of Milestone 2: Admin & Permissions

-- Drop old placeholder policies
DROP POLICY IF EXISTS "build_sheets_select_policy" ON build_sheets;
DROP POLICY IF EXISTS "build_sheets_insert_policy" ON build_sheets;
DROP POLICY IF EXISTS "build_sheets_update_policy" ON build_sheets;
DROP POLICY IF EXISTS "build_sheets_delete_policy" ON build_sheets;
DROP POLICY IF EXISTS "audit_log_select_policy" ON audit_log;
DROP POLICY IF EXISTS "audit_log_insert_policy" ON audit_log;

-- Helper function to get user role
CREATE OR REPLACE FUNCTION get_user_role(user_uuid UUID)
RETURNS user_role AS $$
  SELECT role FROM profiles WHERE id = user_uuid;
$$ LANGUAGE SQL SECURITY DEFINER;

-- Profiles Policies
CREATE POLICY "profiles_select_own"
  ON profiles FOR SELECT
  TO authenticated
  USING (id = auth.uid());

CREATE POLICY "profiles_select_all_admin"
  ON profiles FOR SELECT
  TO authenticated
  USING (get_user_role(auth.uid()) IN ('admin', 'developer'));

CREATE POLICY "profiles_insert_admin"
  ON profiles FOR INSERT
  TO authenticated
  WITH CHECK (get_user_role(auth.uid()) IN ('admin', 'developer'));

CREATE POLICY "profiles_update_own"
  ON profiles FOR UPDATE
  TO authenticated
  USING (id = auth.uid())
  WITH CHECK (id = auth.uid() AND role = (SELECT role FROM profiles WHERE id = auth.uid()));

CREATE POLICY "profiles_update_admin"
  ON profiles FOR UPDATE
  TO authenticated
  USING (get_user_role(auth.uid()) IN ('admin', 'developer'))
  WITH CHECK (get_user_role(auth.uid()) IN ('admin', 'developer'));

CREATE POLICY "profiles_delete_admin"
  ON profiles FOR DELETE
  TO authenticated
  USING (get_user_role(auth.uid()) IN ('admin', 'developer'));

-- Build Sheets Policies
CREATE POLICY "build_sheets_select_own"
  ON build_sheets FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "build_sheets_select_all_admin"
  ON build_sheets FOR SELECT
  TO authenticated
  USING (get_user_role(auth.uid()) IN ('admin', 'developer'));

CREATE POLICY "build_sheets_insert_own"
  ON build_sheets FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "build_sheets_update_own"
  ON build_sheets FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid() AND status = 'draft')
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "build_sheets_update_admin"
  ON build_sheets FOR UPDATE
  TO authenticated
  USING (get_user_role(auth.uid()) IN ('admin', 'developer'))
  WITH CHECK (get_user_role(auth.uid()) IN ('admin', 'developer'));

CREATE POLICY "build_sheets_delete_own"
  ON build_sheets FOR DELETE
  TO authenticated
  USING (user_id = auth.uid() AND status = 'draft');

CREATE POLICY "build_sheets_delete_admin"
  ON build_sheets FOR DELETE
  TO authenticated
  USING (get_user_role(auth.uid()) IN ('admin', 'developer'));

-- Form Permissions Policies
CREATE POLICY "form_permissions_select_own"
  ON form_permissions FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "form_permissions_select_all_admin"
  ON form_permissions FOR SELECT
  TO authenticated
  USING (get_user_role(auth.uid()) IN ('admin', 'developer'));

CREATE POLICY "form_permissions_insert_admin"
  ON form_permissions FOR INSERT
  TO authenticated
  WITH CHECK (get_user_role(auth.uid()) IN ('admin', 'developer'));

CREATE POLICY "form_permissions_delete_admin"
  ON form_permissions FOR DELETE
  TO authenticated
  USING (get_user_role(auth.uid()) IN ('admin', 'developer'));

-- Submission Versions Policies
CREATE POLICY "submission_versions_select_own"
  ON submission_versions FOR SELECT
  TO authenticated
  USING (
    submission_id IN (
      SELECT id FROM build_sheets WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "submission_versions_select_all_admin"
  ON submission_versions FOR SELECT
  TO authenticated
  USING (get_user_role(auth.uid()) IN ('admin', 'developer'));

CREATE POLICY "submission_versions_insert_admin"
  ON submission_versions FOR INSERT
  TO authenticated
  WITH CHECK (get_user_role(auth.uid()) IN ('admin', 'developer'));

-- Audit Log Policies
CREATE POLICY "audit_log_select_admin"
  ON audit_log FOR SELECT
  TO authenticated
  USING (get_user_role(auth.uid()) IN ('admin', 'developer'));

CREATE POLICY "audit_log_insert_system"
  ON audit_log FOR INSERT
  TO authenticated
  WITH CHECK (true);
