import { beforeEach, describe, expect, it, vi } from 'vitest';

const { getOwnContact, updateOwnContact } = vi.hoisted(() => ({ getOwnContact: vi.fn(), updateOwnContact: vi.fn() }));
vi.mock('@/lib/users/ownContact', () => ({ getOwnContact, updateOwnContact }));
vi.mock('@/lib/errors/safeApiErrorResponse', () => ({
  safeApiErrorResponse: () => new Response(JSON.stringify({ error: 'oops' }), { status: 500 }),
}));

import { ownContactGetResponse, ownContactPutResponse } from '@/lib/users/ownContactResponses';
import { EMPTY_CONTACT } from '@/lib/validation/accountContact';

const deps = { db: {} as never, audit: vi.fn() };
const saved = { ...EMPTY_CONTACT, phone: '+1 512' };

describe('ownContactGetResponse', () => {
  beforeEach(() => vi.clearAllMocks());

  it('answers with the caller\'s contact details', async () => {
    getOwnContact.mockResolvedValue(saved);
    const response = await ownContactGetResponse(deps, 'u1');
    expect(await response.json()).toEqual(saved);
    expect(getOwnContact).toHaveBeenCalledWith(deps.db, 'u1');
  });

  it('hides a failed read behind a generic 500', async () => {
    getOwnContact.mockRejectedValue(new Error('db down'));
    expect((await ownContactGetResponse(deps, 'u1')).status).toBe(500);
  });
});

describe('ownContactPutResponse', () => {
  beforeEach(() => vi.clearAllMocks());

  it('saves the validated details on the caller\'s row', async () => {
    updateOwnContact.mockResolvedValue(saved);
    const response = await ownContactPutResponse(deps, 'u1', { phone: ' +1 512 ' });
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual(saved);
    expect(updateOwnContact).toHaveBeenCalledWith(deps, 'u1', saved);
  });

  it('refuses invalid details with one message per field', async () => {
    const response = await ownContactPutResponse(deps, 'u1', { secondary_contact_name: 'Grace' });
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({
      error: 'Validation failed',
      details: { secondary_contact_email: 'Enter the secondary contact email' },
    });
    expect(updateOwnContact).not.toHaveBeenCalled();
  });

  it('refuses a field that is not a contact detail, and reads a missing body as empty', async () => {
    const refused = await ownContactPutResponse(deps, 'u1', { role: 'admin' });
    expect((await refused.json()).details).toHaveProperty('form');
    updateOwnContact.mockResolvedValue(EMPTY_CONTACT);
    expect((await ownContactPutResponse(deps, 'u1', undefined)).status).toBe(200);
  });

  it('hides a failed write behind a generic 500', async () => {
    updateOwnContact.mockRejectedValue(new Error('check'));
    expect((await ownContactPutResponse(deps, 'u1', {})).status).toBe(500);
  });
});
