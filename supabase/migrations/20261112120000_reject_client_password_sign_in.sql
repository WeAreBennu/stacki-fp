-- Clients sign in with the email link only (issue #181, decision D3).
-- The app server already refuses a client password session, but Supabase
-- itself still issued one, which reached REST and Storage directly. This
-- enforces the rule inside Supabase.
--
-- 1. A Custom Access Token hook. GoTrue calls it before it issues an access
--    token: on every sign-in and on every refresh. It returns an error, so no
--    token is issued, when the profile role is 'client' and the token was
--    not produced by an email-link (otp) sign-in. A missing or unreadable amr
--    claim counts as "not an email link" for a client (fail closed). Staff
--    and users without a profile are unaffected.
-- 2. Existing client passwords are cleared so they stop working.
--
-- The hook must also be switched on in the Auth config: local docker-compose
-- (GOTRUE_HOOK_CUSTOM_ACCESS_TOKEN_*), supabase/config.toml for the CLI, and
-- the hosted projects (Dashboard > Authentication > Hooks).

CREATE OR REPLACE FUNCTION public.reject_client_password_sign_in(event jsonb)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  user_role public.user_role;
  amr jsonb := event #> '{claims,amr}';
  has_methods boolean;
  used_password boolean;
BEGIN
  SELECT role INTO user_role FROM public.profiles WHERE id = (event ->> 'user_id')::uuid;

  -- Staff, or no profile yet: password sign-in stays available.
  IF user_role IS DISTINCT FROM 'client' THEN
    RETURN event;
  END IF;

  has_methods := jsonb_typeof(amr) = 'array' AND jsonb_array_length(amr) > 0;
  used_password := has_methods AND EXISTS (
    SELECT 1 FROM jsonb_array_elements(amr) AS entry
    WHERE entry ->> 'method' = 'password' OR entry #>> '{}' = 'password'
  );

  IF has_methods AND NOT used_password AND (event ->> 'authentication_method') IS DISTINCT FROM 'password' THEN
    RETURN event;
  END IF;

  RETURN jsonb_build_object(
    'error', jsonb_build_object(
      'http_code', 403,
      'message', 'Clients sign in with the email link.'
    )
  );
END;
$$;

COMMENT ON FUNCTION public.reject_client_password_sign_in(jsonb) IS
  'Auth Custom Access Token hook: refuses to issue a token to a client unless it came from an email-link sign-in.';

-- Only the auth service may call the hook (Supabase hook docs).
GRANT USAGE ON SCHEMA public TO supabase_auth_admin;
GRANT EXECUTE ON FUNCTION public.reject_client_password_sign_in(jsonb) TO supabase_auth_admin;
REVOKE EXECUTE ON FUNCTION public.reject_client_password_sign_in(jsonb) FROM authenticated, anon, public;

-- IRREVERSIBLE: clears the password of every existing client account. The
-- old hashes are not kept, so this cannot be undone. Clients sign in with the
-- email link, which does not need a password. An empty encrypted_password is
-- how GoTrue stores a user who has none.
UPDATE auth.users
SET encrypted_password = ''
WHERE id IN (SELECT id FROM public.profiles WHERE role = 'client');
