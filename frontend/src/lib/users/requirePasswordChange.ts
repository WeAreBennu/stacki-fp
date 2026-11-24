// A password recovery link was used (/auth/confirm, type=recovery): the
// account must choose a new password before anything else. Sets
// profiles.must_change_password, which holds the user on the account step
// (/auth/signup) until changeOwnPassword clears it, and audits the reset.

import { createServerClient } from '@/lib/db/supabase';
import { createAuditLogEntry } from '@/lib/audit/auditService';

export async function requirePasswordChange(userId: string): Promise<void> {
  const { error } = await createServerClient().from('profiles').update({ must_change_password: true }).eq('id', userId);
  if (error) throw new Error(`Failed to set must_change_password: ${error.message}`);
  await createAuditLogEntry({
    user_id: userId,
    action: 'UPDATE',
    resource_type: 'user',
    resource_id: userId,
    old_data: null,
    new_data: { must_change_password: true, password_reset_link_used: true },
  });
}
