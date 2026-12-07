// An API key as the app shows it (Phase II row 7, ADR 0001 D4). The secret
// is never part of it: only its hash is stored, and that never leaves the
// server. `prefix` is the start of the secret, so an admin can tell keys
// apart in the list.

export interface ApiKey {
  id: string;
  name: string;
  prefix: string;
  created_by: string | null;
  created_at: string;
  last_used_at: string | null;
  revoked_at: string | null;
}

// What an admin gets back once, when a key is issued.
export interface IssuedApiKey {
  key: ApiKey;
  secret: string;
}
