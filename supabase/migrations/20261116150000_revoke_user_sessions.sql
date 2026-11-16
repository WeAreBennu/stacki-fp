-- Signs a user out everywhere: deletes all their auth sessions, so no refresh
-- token of theirs works any more. Used when an admin resets a password
-- (userService.resetUserPassword), so whoever held the old password is cut
-- off. Access tokens already issued stay valid until they expire (JWT expiry).
--
-- auth-js's admin.signOut takes the user's JWT, not their id, and GoTrue has
-- no admin "sign out user by id" endpoint, hence this function. Only the
-- service role (the app server) may call it.
--
-- plpgsql so the body is resolved at call time: auth.sessions is created by
-- GoTrue's own migrations, which can run after this one on a fresh stack.

CREATE OR REPLACE FUNCTION public.revoke_user_sessions(target_user_id uuid)
RETURNS integer
LANGUAGE plpgsql
VOLATILE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  revoked integer;
BEGIN
  -- Refresh tokens belong to a session and go with it (ON DELETE CASCADE);
  -- the second delete covers any token without a session.
  DELETE FROM auth.sessions WHERE user_id = target_user_id;
  GET DIAGNOSTICS revoked = ROW_COUNT;
  DELETE FROM auth.refresh_tokens WHERE user_id = target_user_id::text;
  RETURN revoked;
END;
$$;

COMMENT ON FUNCTION public.revoke_user_sessions(uuid) IS
  'Deletes every auth session (and refresh token) of a user. Service role only.';

REVOKE EXECUTE ON FUNCTION public.revoke_user_sessions(uuid) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.revoke_user_sessions(uuid) TO service_role;
