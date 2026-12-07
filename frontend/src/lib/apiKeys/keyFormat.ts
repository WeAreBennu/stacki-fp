// How an API key looks: "qpk_" and 32 random bytes in base64url (47
// characters). The first VISIBLE_LENGTH characters are stored as the
// prefix shown in the admin list; the rest is only ever known to the caller.

export const KEY_PREFIX = 'qpk_';
export const VISIBLE_LENGTH = 12;
const SECRET_BYTES = 32;

export type RandomBytes = (length: number) => Uint8Array;

// Web Crypto runs on Cloudflare Workers and in Node.
export const cryptoRandomBytes: RandomBytes = (length) => crypto.getRandomValues(new Uint8Array(length));

function base64url(bytes: Uint8Array): string {
  const binary = Array.from(bytes, (byte) => String.fromCharCode(byte)).join('');
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function generateApiKey(randomBytes: RandomBytes): { secret: string; prefix: string } {
  const secret = `${KEY_PREFIX}${base64url(randomBytes(SECRET_BYTES))}`;
  return { secret, prefix: secret.slice(0, VISIBLE_LENGTH) };
}
