-- RLS policies for form_schemas and form_drafts (Issue #33)
-- Mirrors the role check already enforced at the API layer
-- (src/lib/auth/requireRole.ts, used by src/pages/api/forms/create.ts
-- and src/pages/api/forms/[id]/update.ts): only developers can write
-- form schemas. Uses get_user_role(), defined in
-- 20260915151262_update_rls_policies.sql.
-- Part of Milestone 3: Multi-Step Forms & Form Builder

-- Form Schemas Policies
CREATE POLICY "form_schemas_select_active"
  ON form_schemas FOR SELECT
  TO authenticated
  USING (deleted_at IS NULL OR get_user_role(auth.uid()) = 'developer');

CREATE POLICY "form_schemas_insert_developer"
  ON form_schemas FOR INSERT
  TO authenticated
  WITH CHECK (get_user_role(auth.uid()) = 'developer');

CREATE POLICY "form_schemas_update_developer"
  ON form_schemas FOR UPDATE
  TO authenticated
  USING (get_user_role(auth.uid()) = 'developer')
  WITH CHECK (get_user_role(auth.uid()) = 'developer');

CREATE POLICY "form_schemas_delete_developer"
  ON form_schemas FOR DELETE
  TO authenticated
  USING (get_user_role(auth.uid()) = 'developer');

-- Form Drafts Policies (own drafts only; admins/developers don't need
-- to see other users' in-progress drafts for the MVP)
CREATE POLICY "form_drafts_select_own"
  ON form_drafts FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "form_drafts_insert_own"
  ON form_drafts FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "form_drafts_update_own"
  ON form_drafts FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "form_drafts_delete_own"
  ON form_drafts FOR DELETE
  TO authenticated
  USING (user_id = auth.uid());
