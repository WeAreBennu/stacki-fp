-- API keys for the public, read-only REST API (/api/v1, Phase II SOW row 7,
-- ADR 0001 D4).
--
-- An admin issues a key in /admin/api-keys for a QP staff system (e.g. the
-- ERP). The secret is shown once and never stored: only its SHA-256 hash
-- (hex) is kept, with a short visible prefix so a key can be recognised in
-- the list. A revoked key stays as a row (revoked_at set) for the audit
-- trail; the guard refuses it.
--
-- Only the app server reads or writes this table, through the service role.
-- RLS is enabled with no policies at all, so a client JWT (anon or
-- authenticated) can never list, read or change a key over PostgREST.

CREATE TABLE IF NOT EXISTS public.api_keys (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  prefix text NOT NULL,
  key_hash text NOT NULL,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  last_used_at timestamptz,
  revoked_at timestamptz,
  CONSTRAINT api_keys_name_length CHECK (char_length(name) BETWEEN 1 AND 100),
  CONSTRAINT api_keys_prefix_length CHECK (char_length(prefix) BETWEEN 4 AND 32),
  CONSTRAINT api_keys_hash_format CHECK (key_hash ~ '^[0-9a-f]{64}$')
);

COMMENT ON TABLE public.api_keys IS 'Read-only API keys for /api/v1. Only the SHA-256 hash of a key is stored.';
COMMENT ON COLUMN public.api_keys.prefix IS 'The first characters of the key, shown so admins can tell keys apart';
COMMENT ON COLUMN public.api_keys.key_hash IS 'SHA-256 of the full key, lowercase hex';

ALTER TABLE public.api_keys ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.api_keys FROM anon, authenticated;

-- Created last: CI waits for this index before trusting the schema is
-- complete (.github/workflows/ci.yml).
CREATE UNIQUE INDEX IF NOT EXISTS api_keys_key_hash_key ON public.api_keys (key_hash);
