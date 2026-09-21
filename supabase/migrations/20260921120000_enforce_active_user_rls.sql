-- Enforce is_active in RLS, and stop audit_log insert forgery
--
-- Two gaps found by manual security review (2026-09-21), neither caught by
-- application code review because both only matter for direct Supabase
-- client access with a still-valid token, bypassing src/middleware.ts
-- entirely:
--
-- 1. Deactivating a user (userService.deactivateUser) only ever set
--    profiles.is_active = false. Every "_own" RLS policy keyed purely on
--    auth.uid(), and every "_admin"/"_developer" policy went through
--    get_user_role(), which returned a role for any profile row regardless
--    of is_active. A deactivated account's token kept full database access.
--
-- 2. audit_log_insert_system allowed any authenticated user to insert a row
--    with WITH CHECK (true) - no binding to auth.uid(), so any signed-in
--    user could forge an audit entry claiming to be any other user_id.
--    Legitimate audit writes (src/lib/audit/auditService.ts) go through the
--    service-role client, which bypasses RLS entirely and is unaffected.

-- get_user_role() backs every "_admin"/"_developer" policy - returning NULL
-- for a deactivated account closes all of them in one place.
CREATE OR REPLACE FUNCTION get_user_role(user_uuid UUID)
RETURNS user_role AS $$
  SELECT role FROM profiles WHERE id = user_uuid AND is_active = true;
$$ LANGUAGE SQL SECURITY DEFINER;

-- Companion helper for the "_own" policies, which check auth.uid() directly
-- rather than going through get_user_role().
CREATE OR REPLACE FUNCTION is_active_user(user_uuid UUID)
RETURNS BOOLEAN AS $$
  SELECT COALESCE((SELECT is_active FROM profiles WHERE id = user_uuid), false);
$$ LANGUAGE SQL SECURITY DEFINER;

-- Profiles
DROP POLICY IF EXISTS "profiles_select_own" ON profiles;
CREATE POLICY "profiles_select_own"
  ON profiles FOR SELECT
  TO authenticated
  USING (id = auth.uid() AND is_active_user(auth.uid()));

DROP POLICY IF EXISTS "profiles_update_own" ON profiles;
CREATE POLICY "profiles_update_own"
  ON profiles FOR UPDATE
  TO authenticated
  USING (id = auth.uid() AND is_active_user(auth.uid()))
  WITH CHECK (
    id = auth.uid()
    AND is_active_user(auth.uid())
    AND role = (SELECT role FROM profiles WHERE id = auth.uid())
  );

-- Build sheets
DROP POLICY IF EXISTS "build_sheets_select_own" ON build_sheets;
CREATE POLICY "build_sheets_select_own"
  ON build_sheets FOR SELECT
  TO authenticated
  USING (user_id = auth.uid() AND is_active_user(auth.uid()));

DROP POLICY IF EXISTS "build_sheets_insert_own" ON build_sheets;
CREATE POLICY "build_sheets_insert_own"
  ON build_sheets FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid() AND is_active_user(auth.uid()));

DROP POLICY IF EXISTS "build_sheets_update_own" ON build_sheets;
CREATE POLICY "build_sheets_update_own"
  ON build_sheets FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid() AND status = 'draft' AND is_active_user(auth.uid()))
  WITH CHECK (user_id = auth.uid() AND is_active_user(auth.uid()));

DROP POLICY IF EXISTS "build_sheets_delete_own" ON build_sheets;
CREATE POLICY "build_sheets_delete_own"
  ON build_sheets FOR DELETE
  TO authenticated
  USING (user_id = auth.uid() AND status = 'draft' AND is_active_user(auth.uid()));

-- Form permissions
DROP POLICY IF EXISTS "form_permissions_select_own" ON form_permissions;
CREATE POLICY "form_permissions_select_own"
  ON form_permissions FOR SELECT
  TO authenticated
  USING (user_id = auth.uid() AND is_active_user(auth.uid()));

-- Submission versions
DROP POLICY IF EXISTS "submission_versions_select_own" ON submission_versions;
CREATE POLICY "submission_versions_select_own"
  ON submission_versions FOR SELECT
  TO authenticated
  USING (
    is_active_user(auth.uid())
    AND submission_id IN (SELECT id FROM build_sheets WHERE user_id = auth.uid())
  );

-- Form drafts
DROP POLICY IF EXISTS "form_drafts_select_own" ON form_drafts;
CREATE POLICY "form_drafts_select_own"
  ON form_drafts FOR SELECT
  TO authenticated
  USING (user_id = auth.uid() AND is_active_user(auth.uid()));

DROP POLICY IF EXISTS "form_drafts_insert_own" ON form_drafts;
CREATE POLICY "form_drafts_insert_own"
  ON form_drafts FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid() AND is_active_user(auth.uid()));

DROP POLICY IF EXISTS "form_drafts_update_own" ON form_drafts;
CREATE POLICY "form_drafts_update_own"
  ON form_drafts FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid() AND is_active_user(auth.uid()))
  WITH CHECK (user_id = auth.uid() AND is_active_user(auth.uid()));

DROP POLICY IF EXISTS "form_drafts_delete_own" ON form_drafts;
CREATE POLICY "form_drafts_delete_own"
  ON form_drafts FOR DELETE
  TO authenticated
  USING (user_id = auth.uid() AND is_active_user(auth.uid()));

-- Form schemas: the deleted_at IS NULL branch had no active-user check at
-- all (the developer branch is already fixed via get_user_role() above).
DROP POLICY IF EXISTS "form_schemas_select_active" ON form_schemas;
CREATE POLICY "form_schemas_select_active"
  ON form_schemas FOR SELECT
  TO authenticated
  USING (
    (deleted_at IS NULL AND is_active_user(auth.uid()))
    OR get_user_role(auth.uid()) = 'developer'
  );

-- Audit log: bind inserted rows to the caller's own identity.
DROP POLICY IF EXISTS "audit_log_insert_system" ON audit_log;
CREATE POLICY "audit_log_insert_own"
  ON audit_log FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());
