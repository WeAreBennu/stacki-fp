import { describe, expect, it } from 'vitest';
import { assignClientResponse, NOT_CLIENT_MESSAGE, NOT_MEMBER_MESSAGE, unlinkClientResponse } from '@/lib/companies/clients/membershipResponses';
import { CLIENT } from './membershipDeps';

const reply = async (response: Response) => ({ status: response.status, body: await response.json() });

describe('company clients API replies', () => {
  it('answers a link or move like a user edit, and refuses staff accounts', async () => {
    expect(await reply(assignClientResponse({ ok: true, user: CLIENT }))).toEqual({ status: 200, body: CLIENT });
    expect((await reply(assignClientResponse({ ok: false, reason: 'not_found' }))).status).toBe(404);
    expect((await reply(assignClientResponse({ ok: false, reason: 'company_inactive' }))).status).toBe(400);
    expect(await reply(assignClientResponse({ ok: false, reason: 'not_client' }))).toEqual({ status: 400, body: { error: NOT_CLIENT_MESSAGE } });
  });

  it('answers a removal, or 404 for a user not in the company', async () => {
    expect(await reply(unlinkClientResponse({ ok: true, user: CLIENT }))).toEqual({ status: 200, body: CLIENT });
    expect(await reply(unlinkClientResponse({ ok: false, reason: 'not_member' }))).toEqual({ status: 404, body: { error: NOT_MEMBER_MESSAGE } });
  });
});
