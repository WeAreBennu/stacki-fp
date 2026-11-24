-- Issue #88: RLS is row-level only. build_sheets_select_own lets a client
-- select every column of their own row, so review_notes and reviewed_by
-- (admin-internal) leak through a direct table query even though
-- build_sheets_customer_view already hides them.
--
-- All app server code reads build_sheets with the service-role client
-- (src/lib/db/supabase.ts createServerClient), which bypasses grants
-- entirely, so this only affects a client or staff user's own JWT querying
-- PostgREST directly. Staff never reads review fields through the
-- authenticated role either, only through the service role, so revoking the
-- columns closes the gap for both.
--
-- A column-level REVOKE has no effect while a table-level SELECT grant to
-- the same role still stands - table and column privileges are additive, so
-- the broader grant wins. The table-level SELECT must be revoked and
-- regranted with an explicit column list that excludes the two fields.

REVOKE SELECT ON public.build_sheets FROM authenticated;
GRANT SELECT (
  id, user_id, form_id, form_data, status, created_at, updated_at, form_schema_id,
  version, search_text, document_number, document_revision, module_revisions,
  flow_version, reference, rule_warnings, company_id
) ON public.build_sheets TO authenticated;
