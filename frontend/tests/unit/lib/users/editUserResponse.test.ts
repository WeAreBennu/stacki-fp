import { describe, expect, it } from 'vitest';
import { COMPANY_INACTIVE_MESSAGE, EMAIL_TAKEN_MESSAGE, editUserResponse } from '@/lib/users/editUserResponse';

const reply = async (response: Response) => ({ status: response.status, body: await response.json() });

describe('editUserResponse', () => {
  it('answers the saved user, 404 or 409 for the email', async () => {
    expect(await reply(editUserResponse({ ok: true, user: { id: 'u1' } as never }))).toEqual({ status: 200, body: { id: 'u1' } });
    expect((await reply(editUserResponse({ ok: false, reason: 'not_found' }))).status).toBe(404);
    expect(await reply(editUserResponse({ ok: false, reason: 'email_taken' }))).toEqual({
      status: 409,
      body: { error: EMAIL_TAKEN_MESSAGE, details: [{ path: ['email'], message: EMAIL_TAKEN_MESSAGE }] },
    });
  });

  it('answers 400 naming the company field when the company is missing or inactive', async () => {
    expect(await reply(editUserResponse({ ok: false, reason: 'company_required' }))).toEqual({
      status: 400,
      body: { error: "Choose the client's company", details: [{ path: ['company_id'], message: "Choose the client's company" }] },
    });
    expect((await reply(editUserResponse({ ok: false, reason: 'company_inactive' }))).body.error).toBe(COMPANY_INACTIVE_MESSAGE);
  });
});
