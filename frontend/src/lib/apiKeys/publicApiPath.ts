// The public, versioned API. Its routes authenticate only by API key
// (requireApiKey): the middleware resolves no session user for them and
// never redirects them to sign-in.

export const PUBLIC_API_BASE = '/api/v1';

export function isPublicApiPath(path: string): boolean {
  return path === PUBLIC_API_BASE || path.startsWith(`${PUBLIC_API_BASE}/`);
}
