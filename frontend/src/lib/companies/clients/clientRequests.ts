// The Clients section's requests (#199), with the session-carrying fetcher
// passed in, as in ../companyRequests.ts. A new client is created through
// the user API with the company set (same rules as User management); the
// main contact is a company edit.

import type { ClientSignInMode } from '@/lib/auth/clientSignInMode';
import type { User } from '@/lib/users/types';
import { jsonInit, send, updateCompanyRequest, type CompanyFetcher } from '../companyRequests';
import type { CompanyMember } from './types';

export interface NewClient {
  email: string;
  // Only in `password` sign-in mode: a temporary password.
  password?: string;
}

const clientsUrl = (companyId: string) => `/api/companies/${companyId}/clients`;
const membershipUrl = (companyId: string, userId: string) => `${clientsUrl(companyId)}/${userId}`;

export const listMembersRequest = (fetcher: CompanyFetcher, companyId: string) =>
  send<CompanyMember[]>(fetcher, clientsUrl(companyId), { method: 'GET' }, 'Could not load the clients.');

export const listUsersRequest = (fetcher: CompanyFetcher) =>
  send<User[]>(fetcher, '/api/users', { method: 'GET' }, 'Could not load the users.');

export function createClientRequest(fetcher: CompanyFetcher, companyId: string, client: NewClient, mode: ClientSignInMode) {
  const body = { email: client.email.trim(), role: 'client', company_id: companyId, ...(mode === 'password' ? { password: client.password } : {}) };
  return send<User>(fetcher, '/api/users', jsonInit('POST', body), 'Could not add the client.');
}

export const linkClientRequest = (fetcher: CompanyFetcher, companyId: string, userId: string) =>
  send<User>(fetcher, membershipUrl(companyId, userId), { method: 'PUT' }, 'Could not link the client.');

export const unlinkClientRequest = (fetcher: CompanyFetcher, companyId: string, userId: string) =>
  send<User>(fetcher, membershipUrl(companyId, userId), { method: 'DELETE' }, 'Could not remove the client.');

export const deactivateClientRequest = (fetcher: CompanyFetcher, userId: string) =>
  send<User>(fetcher, `/api/users/${userId}/deactivate`, { method: 'POST' }, 'Could not deactivate the client.');

export const setMainContactRequest = (fetcher: CompanyFetcher, companyId: string, userId: string | null) =>
  updateCompanyRequest(fetcher, companyId, { main_contact_id: userId });

// Clients who belong to no company: the ones an admin may link.
export const unlinkedClients = (users: readonly User[]) => users.filter((user) => user.role === 'client' && !user.company_id);
