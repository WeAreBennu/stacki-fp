import { describe, expect, it } from 'vitest';
import {
  createCompanyResponse,
  editCompanyResponse,
  inUseMessage,
  NAME_TAKEN_MESSAGE,
  removeCompanyResponse,
  validationResponse,
} from '@/lib/companies/companyResponses';
import { createCompanySchema } from '@/lib/companies/validation';
import { ACME } from './fakeStore';

const reply = async (response: Response) => ({ status: response.status, body: response.status === 204 ? null : await response.json() });
const taken = { error: NAME_TAKEN_MESSAGE, details: [{ path: ['name'], message: NAME_TAKEN_MESSAGE }] };

describe('company API replies', () => {
  it('names each invalid field', async () => {
    const error = createCompanySchema.safeParse({ name: ' ' }).error!;
    expect(await reply(validationResponse(error))).toEqual({
      status: 400,
      body: { error: 'Validation failed', details: [{ path: ['name'], message: 'Company name is required' }] },
    });
  });

  it('answers a created company or a taken name', async () => {
    expect(await reply(createCompanyResponse({ ok: true, company: ACME }))).toEqual({ status: 201, body: ACME });
    expect(await reply(createCompanyResponse({ ok: false, reason: 'name_taken' }))).toEqual({ status: 409, body: taken });
  });

  it('answers an edited company, a missing one or a taken name', async () => {
    expect(await reply(editCompanyResponse({ ok: true, company: ACME }))).toEqual({ status: 200, body: ACME });
    expect((await reply(editCompanyResponse({ ok: false, reason: 'not_found' }))).status).toBe(404);
    expect(await reply(editCompanyResponse({ ok: false, reason: 'name_taken' }))).toEqual({ status: 409, body: taken });
    const notMember = 'The main contact must be one of the company users';
    expect(await reply(editCompanyResponse({ ok: false, reason: 'not_member' }))).toEqual({
      status: 400,
      body: { error: notMember, details: [{ path: ['main_contact_id'], message: notMember }] },
    });
  });

  it('answers a deletion, a missing company, or why it is in use', async () => {
    expect(await reply(removeCompanyResponse({ ok: true }))).toEqual({ status: 204, body: null });
    expect((await reply(removeCompanyResponse({ ok: false, reason: 'not_found' }))).status).toBe(404);
    const usage = { users: 1, submissions: 2 };
    expect(await reply(removeCompanyResponse({ ok: false, reason: 'in_use', usage }))).toEqual({
      status: 409,
      body: { error: inUseMessage(usage), usage },
    });
  });

  it('counts users and submissions in words', () => {
    expect(inUseMessage({ users: 1, submissions: 2 })).toBe(
      'This company has 1 user and 2 submissions, so it cannot be deleted. Deactivate it instead.',
    );
    expect(inUseMessage({ users: 3, submissions: 1 })).toMatch(/^This company has 3 users and 1 submission,/);
  });
});
