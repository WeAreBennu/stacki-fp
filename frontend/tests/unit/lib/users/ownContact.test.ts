import { describe, expect, it, vi } from 'vitest';
import { getOwnContact, getOwnIdentity, updateOwnContact } from '@/lib/users/ownContact';
import { EMPTY_CONTACT } from '@/lib/validation/accountContact';

const FIELDS = 'phone, secondary_contact_name, secondary_contact_email, secondary_contact_phone';
const input = { ...EMPTY_CONTACT, phone: '+1 512 555 0100' };

// Minimal PostgREST builder: every chain method returns itself, single() resolves.
function builder(result: unknown) {
  const b: Record<string, unknown> = {};
  for (const m of ['select', 'update', 'eq']) b[m] = vi.fn(() => b);
  b.single = vi.fn(async () => result);
  b.maybeSingle = vi.fn(async () => result);
  return b as Record<string, ReturnType<typeof vi.fn>>;
}

const dbOf = (...builders: unknown[]) => {
  const from = vi.fn();
  for (const b of builders) from.mockReturnValueOnce(b);
  return { from } as never;
};

describe('getOwnContact', () => {
  it('reads only the contact fields of the given user', async () => {
    const read = builder({ data: EMPTY_CONTACT, error: null });
    expect(await getOwnContact(dbOf(read), 'u1')).toEqual(EMPTY_CONTACT);
    expect(read.select).toHaveBeenCalledWith(FIELDS);
    expect(read.eq).toHaveBeenCalledWith('id', 'u1');
  });

  it('throws when the read fails', async () => {
    await expect(getOwnContact(dbOf(builder({ data: null, error: { message: 'boom' } })), 'u1')).rejects.toThrow(
      'Failed to load contact details: boom',
    );
  });
});

describe('getOwnIdentity', () => {
  it('reads email, first_name and last_name of the given user', async () => {
    const identity = { email: 'ada@acme.example', first_name: 'Ada', last_name: 'Lovelace' };
    const read = builder({ data: identity, error: null });
    expect(await getOwnIdentity(dbOf(read), 'u1')).toEqual(identity);
    expect(read.select).toHaveBeenCalledWith('email, first_name, last_name');
    expect(read.eq).toHaveBeenCalledWith('id', 'u1');
  });

  it('returns null when the profile is missing', async () => {
    expect(await getOwnIdentity(dbOf(builder({ data: null, error: null })), 'u1')).toBeNull();
  });

  it('throws when the read fails', async () => {
    await expect(getOwnIdentity(dbOf(builder({ data: null, error: { message: 'boom' } })), 'u1')).rejects.toThrow(
      'Failed to load account identity: boom',
    );
  });
});

describe('updateOwnContact', () => {
  it('writes the caller\'s own row and audits old and new values', async () => {
    const write = builder({ data: input, error: null });
    const audit = vi.fn();
    const db = dbOf(builder({ data: EMPTY_CONTACT, error: null }), write);

    expect(await updateOwnContact({ db, audit }, 'u1', input)).toEqual(input);
    expect(write.update).toHaveBeenCalledWith(input);
    expect(write.eq).toHaveBeenCalledWith('id', 'u1');
    expect(audit).toHaveBeenCalledWith({
      user_id: 'u1', action: 'UPDATE', resource_type: 'profile', resource_id: 'u1', old_data: EMPTY_CONTACT, new_data: input,
    });
  });

  it('throws without auditing when the write fails', async () => {
    const audit = vi.fn();
    const db = dbOf(builder({ data: EMPTY_CONTACT, error: null }), builder({ data: null, error: { message: 'check' } }));
    await expect(updateOwnContact({ db, audit }, 'u1', input)).rejects.toThrow('Failed to update contact details: check');
    expect(audit).not.toHaveBeenCalled();
  });
});
