// SHA-256 of a key, as lowercase hex: the only form of the secret the
// database holds (api_keys.key_hash). A key is 32 random bytes, so a plain
// fast hash is enough; there is nothing to brute-force.

export async function hashApiKey(secret: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(secret));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
}
