-- Drop per-form permissions (#181, decision D2)
--
-- The builder edits only the build sheet's modules and flow, and access is
-- decided by role alone: staff (admin, developer) reach every form_schemas
-- row; an active client reaches only the build sheet flow. Modules are
-- internal building blocks and ordinary forms are no longer filled by
-- clients. This matches canFillForm() in src/lib/forms/formAccess.ts.
--
-- form_schemas_select_active (last set in
-- 20260922120000_form_permissions_uuid_and_client_gating.sql) is the only
-- policy outside form_permissions itself that reads the table. The table's
-- own policies (form_permissions_select_own, _select_all_admin,
-- _insert_admin, _delete_admin) and its foreign keys go with DROP TABLE.

DROP POLICY IF EXISTS "form_schemas_select_active" ON form_schemas;
CREATE POLICY "form_schemas_select_active"
  ON form_schemas FOR SELECT
  TO authenticated
  USING (
    get_user_role(auth.uid()) IN ('admin', 'developer')
    OR (
      deleted_at IS NULL
      AND is_active_user(auth.uid())
      AND kind = 'flow'
    )
  );

DROP TABLE IF EXISTS form_permissions;
