-- The Custom Access Token hook (20261112130000_reject_client_password_sign_in.sql)
-- also refuses a user with no profile row. Every portal account is added by an
-- admin, who creates the auth user and its profile together
-- (userService.createUser); the user signs in later. An auth user without a
-- profile is therefore never a portal account: a public signup (signups are
-- off, this is the second lock), a failed admin create, or a stray user added
-- in the dashboard. No token is issued to it.
--
-- Everything else is unchanged: a client must use an email-link sign-in,
-- staff may use a password.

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

  IF NOT FOUND THEN
    RETURN jsonb_build_object(
      'error', jsonb_build_object(
        'http_code', 403,
        'message', 'No portal account for this sign-in.'
      )
    );
  END IF;

  -- Staff: password sign-in stays available.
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
  'Auth Custom Access Token hook: refuses a user with no profile, and a client unless the token came from an email-link sign-in.';
