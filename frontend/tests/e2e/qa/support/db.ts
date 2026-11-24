// Service-role REST access for arranging and inspecting test data.
// Test-only: bypasses RLS with the service role key, so it must never be
// imported from src/ (it would leak the key into the client bundle).

import { SERVICE_ROLE_KEY, SUPABASE_URL } from './env';

const serviceHeaders = {
  apikey: SERVICE_ROLE_KEY,
  Authorization: `Bearer ${SERVICE_ROLE_KEY}`,
  'Content-Type': 'application/json',
};

export async function rest<T = any>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    ...init,
    headers: { ...serviceHeaders, Prefer: 'return=representation', ...(init.headers ?? {}) },
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`${init.method ?? 'GET'} ${path} -> ${res.status}: ${text}`);
  return (text ? JSON.parse(text) : null) as T;
}

export async function storage(path: string, init: RequestInit = {}): Promise<Response> {
  return fetch(`${SUPABASE_URL}/storage/v1/${path}`, {
    ...init,
    headers: { apikey: SERVICE_ROLE_KEY, Authorization: `Bearer ${SERVICE_ROLE_KEY}`, ...(init.headers ?? {}) },
  });
}

export async function authAdmin<T = any>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(`${SUPABASE_URL}/auth/v1/admin/${path}`, {
    ...init,
    headers: { ...serviceHeaders, ...(init.headers ?? {}) },
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`auth admin ${path} -> ${res.status}: ${text}`);
  return (text ? JSON.parse(text) : null) as T;
}

export interface Profile {
  id: string;
  email: string;
  role: string;
  is_active: boolean;
  company_id: string | null;
  first_name: string | null;
  last_name: string | null;
  job_title: string | null;
  must_change_password: boolean;
}

export async function profileByEmail(email: string): Promise<Profile> {
  const rows = await rest<Profile[]>(`profiles?email=eq.${encodeURIComponent(email)}&select=*`);
  if (!rows[0]) throw new Error(`no profile for ${email}: run scripts/seed-qa-users.ts`);
  return rows[0];
}

export interface CompanyRow {
  id: string;
  name: string;
  slug: string;
  is_active: boolean;
  main_phone: string | null;
}

// A company (#198) by its slug, e.g. one seeded by scripts/seed-qa-users.ts.
export async function companyBySlug(slug: string): Promise<CompanyRow> {
  const rows = await rest<CompanyRow[]>(`companies?slug=eq.${encodeURIComponent(slug)}&select=*`);
  if (!rows[0]) throw new Error(`no company ${slug}: run scripts/seed-qa-users.ts`);
  return rows[0];
}

// The company of a profile, or null.
export async function companyOfProfile(profile: Pick<Profile, 'company_id'>): Promise<CompanyRow | null> {
  if (!profile.company_id) return null;
  const rows = await rest<CompanyRow[]>(`companies?id=eq.${profile.company_id}&select=*`);
  return rows[0] ?? null;
}

export async function updateProfile(email: string, patch: Partial<Profile>): Promise<void> {
  await rest(`profiles?email=eq.${encodeURIComponent(email)}`, {
    method: 'PATCH',
    body: JSON.stringify(patch),
  });
}

export async function authUserExists(email: string): Promise<boolean> {
  const body = await authAdmin<{ users: { email: string }[] }>('users?page=1&per_page=1000');
  return body.users.some(u => u.email.toLowerCase() === email.toLowerCase());
}
