import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

const { createAuditLogEntry, getItarMarking } = vi.hoisted(() => ({
  createAuditLogEntry: vi.fn(),
  getItarMarking: vi.fn(async () => 'MARKING'),
}));
vi.mock('@/lib/audit/auditService', () => ({ createAuditLogEntry }));
vi.mock('@/lib/confidential/marking', () => ({ getItarMarking }));

import { presentSubmission, redactSubmission, presentVersion } from '@/lib/confidential/presentSubmission';
import { encryptValue } from '@/lib/confidential/cipher';

const base = { id: 's1', user_id: 'c1', form_schema_id: 'f1', itar_controlled: false, form_data: { die: { notes: 'n' } } } as any;

describe('presentSubmission', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.CONFIDENTIAL_DATA_KEY = Buffer.alloc(32, 4).toString('base64');
  });
  afterEach(() => {
    delete process.env.CONFIDENTIAL_DATA_KEY;
  });

  it('returns an uncontrolled submission as-is, without logging or marking', async () => {
    const out = await presentSubmission(base, 'viewer');
    expect(out).toEqual({ ...base, confidential_fields: [] });
    expect(createAuditLogEntry).not.toHaveBeenCalled();
  });

  it('decrypts a controlled submission, attaches the marking and logs the view', async () => {
    const token = await encryptValue(150, 'f1:die.thickness');
    const out = await presentSubmission({ ...base, itar_controlled: true, form_data: { die: { thickness: token } } }, 'viewer');

    expect(out.form_data).toEqual({ die: { thickness: 150 } });
    expect(out.confidential_fields).toEqual(['die.thickness']);
    expect(out.itar_marking).toBe('MARKING');
    expect(createAuditLogEntry).toHaveBeenCalledWith({
      user_id: 'viewer', action: 'VIEW', resource_type: 'submission', resource_id: 's1', itar_controlled: true,
    });
  });

  it('copes with a legacy submission that has no form schema id', async () => {
    expect((await presentSubmission({ ...base, form_schema_id: null }, 'v')).form_data).toEqual(base.form_data);
  });
});

describe('redactSubmission', () => {
  it('replaces encrypted values for list views', async () => {
    process.env.CONFIDENTIAL_DATA_KEY = Buffer.alloc(32, 4).toString('base64');
    const token = await encryptValue(1, 'f1:die.x');
    expect(redactSubmission({ ...base, form_data: { die: { x: token } } }).form_data).toEqual({ die: { x: '[Confidential]' } });
    delete process.env.CONFIDENTIAL_DATA_KEY;
  });
});

describe('presentVersion', () => {
  it('decrypts both sides of a version', async () => {
    process.env.CONFIDENTIAL_DATA_KEY = Buffer.alloc(32, 4).toString('base64');
    const a = await encryptValue(1, 'f1:die.x');
    const b = await encryptValue(2, 'f1:die.x');
    const out = await presentVersion({ id: 'v1', old_data: { die: { x: a } }, new_data: { die: { x: b } } } as any, 'f1');
    expect(out.old_data).toEqual({ die: { x: 1 } });
    expect(out.new_data).toEqual({ die: { x: 2 } });
    delete process.env.CONFIDENTIAL_DATA_KEY;
  });
});
