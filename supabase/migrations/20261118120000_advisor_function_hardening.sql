-- Clears the Supabase security advisor warnings found on the first hosted push.
--
-- 1. get_user_role(uuid) and is_active_user(uuid) no longer run for signed-out
--    callers (lint 0028, "Public Can Execute SECURITY DEFINER Function").
--    20261116140000 already made both answer only about auth.uid(), so a
--    signed-out call returned nothing useful; it kept EXECUTE for anon so a
--    policy evaluated for anon would not fail with "permission denied for
--    function". Every policy that calls them (public tables and
--    storage.objects) is now TO authenticated only, so anon never evaluates
--    them. A new policy that calls them must also be TO authenticated.
--    authenticated keeps EXECUTE: the policies need it (lint 0029 stays, and
--    is harmless because the functions only answer about the caller).
--    Nothing in the app calls them over RPC.
--
-- 2. Fixed search_path on the functions that had none (lint 0011,
--    "Function Search Path Mutable"). They are SECURITY INVOKER and use
--    unqualified names in public, so search_path is set to public, which is
--    what they resolved against before.

REVOKE EXECUTE ON FUNCTION public.get_user_role(uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.is_active_user(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_user_role(uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.is_active_user(uuid) TO authenticated, service_role;

ALTER FUNCTION public.update_updated_at_column() SET search_path = public;
ALTER FUNCTION public.prevent_audit_log_modification() SET search_path = public;
ALTER FUNCTION public.update_form_drafts_saved_at() SET search_path = public;
ALTER FUNCTION public.build_sheets_set_search_text() SET search_path = public;
ALTER FUNCTION public.prevent_form_schema_version_delete() SET search_path = public;
ALTER FUNCTION public.record_form_schema_creation() SET search_path = public;
ALTER FUNCTION public.update_form_schema_with_version(uuid, text, text, integer, jsonb, uuid, text, text, text) SET search_path = public;
ALTER FUNCTION public.keep_document_snapshot_immutable() SET search_path = public;
ALTER FUNCTION public.submit_form_and_clear_draft(uuid, uuid, jsonb, jsonb, integer) SET search_path = public;
ALTER FUNCTION public.generate_build_sheet_reference() SET search_path = public;
ALTER FUNCTION public.build_sheets_set_reference() SET search_path = public;
ALTER FUNCTION public.protect_must_change_password() SET search_path = public;
