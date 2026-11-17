-- public.auth_settings (20261116130000) is meant to be read and updated by
-- the service role only, never inserted into, deleted from or truncated.
-- Supabase's default privileges grant service_role ALL on new public tables,
-- so the earlier GRANT SELECT, UPDATE added to that instead of limiting it.
-- Reset service_role to exactly SELECT, UPDATE. The single row stays.

REVOKE ALL ON public.auth_settings FROM service_role;
GRANT SELECT, UPDATE ON public.auth_settings TO service_role;
