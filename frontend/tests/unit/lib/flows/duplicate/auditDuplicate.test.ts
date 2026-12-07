import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('@/lib/audit/auditService', () => ({ createAuditLogEntry: vi.fn() }));
vi.mock('@/lib/logging/logger', () => ({ logger: { warn: vi.fn() } }));

import { auditDuplicate } from '@/lib/flows/duplicate/auditDuplicate';
import { createAuditLogEntry } from '@/lib/audit/auditService';
import { logger } from '@/lib/logging/logger';

const input = { userId: 'user-1', submissionId: 'sub-1', reference: 'BS-ABC12345' };

describe('auditDuplicate', () => {
  beforeEach(() => vi.clearAllMocks());

  it('records the duplication against the source submission', async () => {
    vi.mocked(createAuditLogEntry).mockResolvedValue();

    await auditDuplicate(input);

    expect(createAuditLogEntry).toHaveBeenCalledWith({
      user_id: 'user-1',
      action: 'INSERT',
      resource_type: 'submission',
      resource_id: 'sub-1',
      new_data: { duplicated_to_draft: true, reference: 'BS-ABC12345' },
    });
    expect(logger.warn).not.toHaveBeenCalled();
  });

  it('logs and carries on when the audit log is down', async () => {
    vi.mocked(createAuditLogEntry).mockRejectedValue(new Error('db down'));

    await expect(auditDuplicate(input)).resolves.toBeUndefined();

    expect(logger.warn).toHaveBeenCalledWith(expect.any(String), { reference: 'BS-ABC12345', error: 'db down' });
  });

  it('logs non-Error failures as text', async () => {
    vi.mocked(createAuditLogEntry).mockRejectedValue('offline');

    await auditDuplicate(input);

    expect(logger.warn).toHaveBeenCalledWith(expect.any(String), { reference: 'BS-ABC12345', error: 'offline' });
  });
});
