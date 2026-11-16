-- Hardens the two SECURITY DEFINER helpers behind the RLS policies.
--
-- get_user_role(uuid) and is_active_user(uuid) were callable by anyone over
-- the REST API (PostgREST exposes public functions as RPC), so a signed-out
-- caller holding the anon key could look up any user's role or active status
-- by id. Every policy calls them with auth.uid(), so each one now answers only
-- about the caller: for any other id it returns NULL / false. Policy behaviour
-- is unchanged, and EXECUTE stays granted so a policy evaluated for the anon
-- role still runs instead of failing with "permission denied for function".
--
-- Both also had no fixed search_path, which the Supabase linter flags for
-- SECURITY DEFINER functions. They now run with an empty search_path and
-- schema-qualified names.

CREATE OR REPLACE FUNCTION public.get_user_role(user_uuid UUID)
RETURNS public.user_role
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT p.role
  FROM public.profiles p
  WHERE p.id = user_uuid
    AND user_uuid = auth.uid()
    AND p.is_active = true;
$$;

CREATE OR REPLACE FUNCTION public.is_active_user(user_uuid UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT COALESCE(
    (SELECT p.is_active
     FROM public.profiles p
     WHERE p.id = user_uuid
       AND user_uuid = auth.uid()),
    false
  );
$$;
