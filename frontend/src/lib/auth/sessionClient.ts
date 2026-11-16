// Server-side Supabase client bound to one request's session cookies (the
// ones the browser client in src/lib/db/supabase.ts writes). Reads them from
// the Cookie header and writes refreshed tokens back through Astro cookies.

import { createServerClient } from '@supabase/ssr';

export interface CookieWriter {
  set(name: string, value: string, options: Record<string, unknown>): void;
}

// Not @supabase/ssr's parseCookieHeader: it calls `cookie.parse` through a
// namespace import of the CommonJS `cookie` package, which is undefined
// under Vite's SSR module runner (TypeError on every request in dev).
function parseCookies(header: string): { name: string; value: string }[] {
  return header
    .split(';')
    .map((part) => part.trim())
    .filter((part) => part.includes('='))
    .map((part) => {
      const index = part.indexOf('=');
      const raw = part.slice(index + 1);
      let value = raw;
      try {
        value = decodeURIComponent(raw);
      } catch {
        // Malformed escape: keep the raw value rather than dropping the cookie.
      }
      return { name: part.slice(0, index), value };
    });
}

// The caller's access token: the Bearer header when there is one (authFetch),
// else the session cookie. Only for a request the middleware already verified.
export async function requestAccessToken(request: Request, cookies: CookieWriter): Promise<string | null> {
  const bearer = request.headers.get('authorization')?.match(/^Bearer (.+)$/i)?.[1];
  if (bearer) return bearer;
  const { data } = await createSessionClient(request, cookies).auth.getSession();
  return data.session?.access_token ?? null;
}

export function createSessionClient(request: Request, cookies: CookieWriter) {
  const secure = new URL(request.url).protocol === 'https:';

  return createServerClient(import.meta.env.PUBLIC_SUPABASE_URL, import.meta.env.PUBLIC_SUPABASE_ANON_KEY, {
    cookies: {
      getAll: () => parseCookies(request.headers.get('cookie') ?? ''),
      setAll: (list) => {
        for (const { name, value, options } of list) cookies.set(name, value, { ...options, secure });
      },
    },
  });
}
