// Records that a client duplicated one of their submissions into a new draft.
// The draft is already saved, so an audit-log outage is logged and does not
// fail the request (AGENTS.md: core functionality degrades gracefully).
import { createAuditLogEntry } from '@/lib/audit/auditService';
import { logger } from '@/lib/logging/logger';

export interface DuplicateAudit {
  userId: string;
  submissionId: string;
  reference: string;
}

export async function auditDuplicate({ userId, submissionId, reference }: DuplicateAudit): Promise<void> {
  try {
    await createAuditLogEntry({
      user_id: userId,
      action: 'INSERT',
      resource_type: 'submission',
      resource_id: submissionId,
      new_data: { duplicated_to_draft: true, reference },
    });
  } catch (error) {
    logger.warn('Audit log entry for a duplicated build sheet failed', {
      reference,
      error: error instanceof Error ? error.message : String(error),
    });
  }
}
