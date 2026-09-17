// fetch() that attaches the current Supabase session as a Bearer token,
// so client calls to our own API routes carry the auth the server checks.

import { supabase } from './supabase';

export async function authFetch(url: string, options: RequestInit = {}): Promise<Response> {
  const {
    data: { session },
  } = await supabase.auth.getSession();

  const headers = new Headers(options.headers);
  if (session) {
    headers.set('Authorization', `Bearer ${session.access_token}`);
  }

  return fetch(url, { ...options, headers });
}
