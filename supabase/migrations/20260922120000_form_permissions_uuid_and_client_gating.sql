-- form_permissions: fix form_id type, enforce it for client-role access
--
-- form_permissions predates form_schemas (Milestone 2 vs Milestone 3) and
-- was never updated: form_id is TEXT with no referential integrity to the
-- UUID-keyed form_schemas table - same class of bug already fixed for
-- build_sheets.form_id (20260921190000_atomic_submit_and_clear_draft.sql).
-- The table has never been read or written by any application code (no
-- hits anywhere in src/), so it's safe to assume it's empty and retype in
-- place rather than migrate data.
ALTER TABLE form_permissions
  ALTER COLUMN form_id TYPE UUID USING form_id::uuid;

ALTER TABLE form_permissions
  ADD CONSTRAINT form_permissions_form_id_fkey
    FOREIGN KEY (form_id) REFERENCES form_schemas(id) ON DELETE CASCADE;

-- Previously ANY active authenticated user could read ANY non-deleted form
-- schema regardless of form_permissions - the table existed, had RLS
-- policies on itself, but nothing ever consulted it when deciding who
-- could see a form. admin/developer remain unrestricted (they manage
-- forms); a client now needs an explicit form_permissions grant.
DROP POLICY IF EXISTS "form_schemas_select_active" ON form_schemas;
CREATE POLICY "form_schemas_select_active"
  ON form_schemas FOR SELECT
  TO authenticated
  USING (
    get_user_role(auth.uid()) IN ('admin', 'developer')
    OR (
      deleted_at IS NULL
      AND is_active_user(auth.uid())
      AND EXISTS (
        SELECT 1 FROM form_permissions fp
        WHERE fp.form_id = form_schemas.id AND fp.user_id = auth.uid()
      )
    )
  );
