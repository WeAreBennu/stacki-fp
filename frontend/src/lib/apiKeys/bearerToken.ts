// The token of an `Authorization: Bearer <token>` header, or null.

export function bearerToken(header: string | null): string | null {
  return header?.match(/^Bearer\s+(\S+)\s*$/i)?.[1] ?? null;
}
