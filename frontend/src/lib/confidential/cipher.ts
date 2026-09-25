// AES-256-GCM encryption for confidential (ITAR controlled) field values.
// Values are encrypted on the server before they reach the database, so
// Supabase, its backups and its logs only ever hold ciphertext. The key
// (CONFIDENTIAL_DATA_KEY, 32 random bytes, base64) is server-only and never
// stored in Supabase. The AAD binds each ciphertext to its form and field,
// so a token copied into another field or form will not decrypt.

const PREFIX = 'enc:v1:';
const IV_BYTES = 12;

export class ConfidentialKeyMissingError extends Error {
  constructor() {
    super('Confidential data encryption is not configured');
    this.name = 'ConfidentialKeyMissingError';
  }
}

const toBase64 = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes));
const fromBase64 = (text: string) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0));
const encode = (text: string) => new TextEncoder().encode(text);

async function getKey(): Promise<CryptoKey> {
  const raw = process.env.CONFIDENTIAL_DATA_KEY ?? import.meta.env?.CONFIDENTIAL_DATA_KEY;
  const bytes = raw ? fromBase64(raw) : null;
  if (!bytes || bytes.byteLength !== 32) throw new ConfidentialKeyMissingError();
  return crypto.subtle.importKey('raw', bytes, 'AES-GCM', false, ['encrypt', 'decrypt']);
}

export async function encryptBytes(plain: Uint8Array, context: string): Promise<Uint8Array<ArrayBuffer>> {
  const key = await getKey();
  const iv = crypto.getRandomValues(new Uint8Array(IV_BYTES));
  const sealed = await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: encode(context) }, key, new Uint8Array(plain));
  const out = new Uint8Array(IV_BYTES + sealed.byteLength);
  out.set(iv);
  out.set(new Uint8Array(sealed), IV_BYTES);
  return out;
}

export async function decryptBytes(sealed: Uint8Array, context: string): Promise<Uint8Array<ArrayBuffer>> {
  const key = await getKey();
  const iv = sealed.slice(0, IV_BYTES);
  const plain = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv, additionalData: encode(context) },
    key,
    sealed.slice(IV_BYTES)
  );
  return new Uint8Array(plain);
}

export function isEncryptedValue(value: unknown): value is string {
  return typeof value === 'string' && /^enc:v1:[A-Za-z0-9+/=]+:[A-Za-z0-9+/=]+$/.test(value);
}

export async function encryptValue(value: unknown, context: string): Promise<string> {
  const sealed = await encryptBytes(encode(JSON.stringify(value)), context);
  return `${PREFIX}${toBase64(sealed.slice(0, IV_BYTES))}:${toBase64(sealed.slice(IV_BYTES))}`;
}

export async function decryptValue(token: string, context: string): Promise<unknown> {
  if (!isEncryptedValue(token)) throw new Error('Not an encrypted value');
  const [iv, body] = token.slice(PREFIX.length).split(':');
  const sealed = new Uint8Array([...fromBase64(iv), ...fromBase64(body)]);
  return JSON.parse(new TextDecoder().decode(await decryptBytes(sealed, context)));
}
