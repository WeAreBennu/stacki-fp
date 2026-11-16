-- The access token hook also refuses a deactivated account
-- (profiles.is_active = false), on sign-in and on every refresh, so a
-- deactivated user gets no new token at all instead of relying on the app and
-- RLS to refuse the one they get. The message is the app's own wording, which
-- the sign-in forms and /auth/confirm show as is.
--
-- Also pins search_path to '' and schema-qualifies every name (Supabase linter:
-- SECURITY DEFINER functions need a fixed search_path).
--
-- Rules, in order:
--   - no profile row: refused (both modes);
--   - deactivated: refused (both modes);
--   - staff: allowed;
--   - client, password mode: allowed;
--   - client, email_link mode: allowed only for an email-link token.

CREATE OR REPLACE FUNCTION public.reject_client_password_sign_in(event jsonb)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  user_role public.user_role;
  user_active boolean;
  mode public.client_sign_in_mode;
  amr jsonb := event #> '{claims,amr}';
  has_methods boolean;
  used_password boolean;
BEGIN
  SELECT p.role, p.is_active INTO user_role, user_active
  FROM public.profiles p
  WHERE p.id = (event ->> 'user_id')::uuid;

  IF NOT FOUND THEN
    RETURN jsonb_build_object(
      'error', jsonb_build_object('http_code', 403, 'message', 'No portal account for this sign-in.')
    );
  END IF;

  IF user_active IS DISTINCT FROM true THEN
    RETURN jsonb_build_object(
      'error', jsonb_build_object('http_code', 403, 'message', 'This account is deactivated')
    );
  END IF;

  IF user_role IS DISTINCT FROM 'client'::public.user_role THEN
    RETURN event;
  END IF;

  SELECT s.client_sign_in_mode INTO mode FROM public.auth_settings s LIMIT 1;
  IF COALESCE(mode, 'password'::public.client_sign_in_mode) = 'password'::public.client_sign_in_mode THEN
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
    'error', jsonb_build_object('http_code', 403, 'message', 'Clients sign in with the email link.')
  );
END;
$$;

COMMENT ON FUNCTION public.reject_client_password_sign_in(jsonb) IS
  'Auth Custom Access Token hook: refuses a user with no profile or a deactivated one; in email_link mode (auth_settings) also a client without an email-link token.';
