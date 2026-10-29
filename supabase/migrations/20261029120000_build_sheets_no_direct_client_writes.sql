-- Issue #88: clients could write build_sheets directly through PostgREST.
-- build_sheets_insert_own let a client insert their own row with any status
-- (e.g. 'approved'), and build_sheets_update_own let them change their own
-- draft to any status, bypassing validation and submit_form_and_clear_draft.
--
-- No client code writes build_sheets with the user's token: submitting, flow
-- submissions and staff edits all go through the server's service-role client,
-- which bypasses RLS. So clients keep read access (build_sheets_select_own)
-- and lose direct insert and update. Staff policies are unchanged.

DROP POLICY IF EXISTS "build_sheets_insert_own" ON build_sheets;
DROP POLICY IF EXISTS "build_sheets_update_own" ON build_sheets;
