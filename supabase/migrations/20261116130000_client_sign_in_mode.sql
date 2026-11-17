-- One switch for how clients sign in, read by both the auth hook and the app.
--
--   password    (default, MVP): clients sign in with a password like staff.
--               No email is needed, so this works without SMTP.
--   email_link  clients sign in with the email link only (PR #186): the hook
--               refuses a client's password token.
--
-- Switch (see docs/auth-setup.md for the full checklist):
--   UPDATE public.auth_settings SET client_sign_in_mode = 'email_link';
-- The app caches the value for up to 30 seconds per server instance.
--
-- Also adds profiles.must_change_password: set when an admin sets or resets
-- someone's password, cleared when they choose their own.

CREATE TYPE public.client_sign_in_mode AS ENUM ('password', 'email_link');

-- A single-row table: the primary key can only be true.
CREATE TABLE public.auth_settings (
  id boolean PRIMARY KEY DEFAULT true CHECK (id),
  client_sign_in_mode public.client_sign_in_mode NOT NULL DEFAULT 'password',
  updated_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO public.auth_settings (id, client_sign_in_mode) VALUES (true, 'password');

COMMENT ON TABLE public.auth_settings IS
  'Auth switches shared by the access token hook and the app. One row. See docs/auth-setup.md.';

CREATE TRIGGER update_auth_settings_updated_at
  BEFORE UPDATE ON public.auth_settings
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- RLS on with no policies: no access through the API roles. Only the
-- service role (the app server, which bypasses RLS) and the auth service.
ALTER TABLE public.auth_settings ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.auth_settings FROM anon, authenticated, public;
GRANT SELECT, UPDATE ON public.auth_settings TO service_role;
GRANT SELECT ON public.auth_settings TO supabase_auth_admin;

-- Forced password change after an admin sets a password.
ALTER TABLE public.profiles ADD COLUMN must_change_password boolean NOT NULL DEFAULT false;

COMMENT ON COLUMN public.profiles.must_change_password IS
  'True after an admin set or reset this user''s password; the app sends them to choose their own.';

-- profiles_update_own lets a user update their own row through the API. They
-- must not be able to clear this flag themselves (the app server clears it
-- with the service role once the new password is set).
CREATE OR REPLACE FUNCTION public.protect_must_change_password()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF current_user IN ('authenticated', 'anon')
     AND NEW.must_change_password IS DISTINCT FROM OLD.must_change_password THEN
    RAISE EXCEPTION 'must_change_password is managed by the server' USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER protect_must_change_password
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.protect_must_change_password();

-- The access token hook, now mode-aware:
--   - no profile row: refused, in both modes;
--   - staff: allowed;
--   - client, password mode: allowed;
--   - client, email_link mode: allowed only for an email-link token.
-- A missing settings row reads as 'password', the same default as the app.
CREATE OR REPLACE FUNCTION public.reject_client_password_sign_in(event jsonb)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  user_role public.user_role;
  mode public.client_sign_in_mode;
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

  IF user_role IS DISTINCT FROM 'client' THEN
    RETURN event;
  END IF;

  SELECT client_sign_in_mode INTO mode FROM public.auth_settings LIMIT 1;
  IF COALESCE(mode, 'password') = 'password' THEN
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
  'Auth Custom Access Token hook: refuses a user with no profile; in email_link mode (auth_settings) also a client without an email-link token.';
