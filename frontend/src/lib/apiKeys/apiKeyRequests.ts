// The API keys page's requests to /api/api-keys*. The fetcher is passed in
// (authFetch in the app) so the request carries the admin's session.

import { jsonInit, send, type CompanyFetcher } from '@/lib/companies/companyRequests';
import type { ApiKey, IssuedApiKey } from './types';

export const listApiKeysRequest = (fetcher: CompanyFetcher) =>
  send<ApiKey[]>(fetcher, '/api/api-keys', { method: 'GET' }, 'Could not load the API keys.');

export const issueApiKeyRequest = (fetcher: CompanyFetcher, name: string) =>
  send<IssuedApiKey>(fetcher, '/api/api-keys', jsonInit('POST', { name }), 'Could not issue the API key.');

export const revokeApiKeyRequest = (fetcher: CompanyFetcher, id: string) =>
  send<ApiKey>(fetcher, `/api/api-keys/${id}`, { method: 'DELETE' }, 'Could not revoke the API key.');
