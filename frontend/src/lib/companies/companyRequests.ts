// The Companies page's requests to /api/companies* (#198). The fetcher is
// passed in (authFetch in the app) so the request carries the session. A
// refusal comes back as a message and, when the server named fields, the
// error for each field.

import type { FieldErrors } from '@/lib/users/accountForm';
import type { Company } from './types';
import type { CreateCompanyInput, UpdateCompanyInput } from './validation';

export type CompanyFetcher = (url: string, init?: RequestInit) => Promise<{ ok: boolean; status?: number; json: () => Promise<unknown> }>;

export type CompanyReply<T> = { ok: true; data: T } | { ok: false; message: string; errors: FieldErrors };

interface ErrorBody {
  error?: string;
  details?: { path: PropertyKey[]; message: string }[];
}

const NETWORK_MESSAGE = 'Could not reach the server. Try again.';

export async function send<T>(fetcher: CompanyFetcher, url: string, init: RequestInit, fallback: string): Promise<CompanyReply<T>> {
  try {
    const response = await fetcher(url, init);
    if (response.status === 204) return { ok: true, data: undefined as T };
    const body = (await response.json()) as T & ErrorBody;
    if (response.ok) return { ok: true, data: body };
    const errors = Object.fromEntries((body.details ?? []).map((detail) => [String(detail.path[0]), detail.message]));
    return { ok: false, message: body.error ?? fallback, errors };
  } catch {
    return { ok: false, message: NETWORK_MESSAGE, errors: {} };
  }
}

export const jsonInit = (method: string, body: unknown): RequestInit => ({
  method,
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
});

export const createCompanyRequest = (fetcher: CompanyFetcher, input: CreateCompanyInput) =>
  send<Company>(fetcher, '/api/companies', jsonInit('POST', input), 'Could not add the company.');

export const updateCompanyRequest = (fetcher: CompanyFetcher, id: string, changes: UpdateCompanyInput) =>
  send<Company>(fetcher, `/api/companies/${id}`, jsonInit('PATCH', changes), 'Could not save the company.');

export const deleteCompanyRequest = (fetcher: CompanyFetcher, id: string) =>
  send<void>(fetcher, `/api/companies/${id}`, { method: 'DELETE' }, 'Could not delete the company.');

export const listCompaniesRequest = (fetcher: CompanyFetcher) =>
  send<Company[]>(fetcher, '/api/companies', { method: 'GET' }, 'Could not load the companies.');
