// Reads and writes the account-page fields on the caller's own profile row.
// Only these four columns are ever touched: role, email and is_active stay
// admin-managed. Every change is written to the audit log.

import { createServerClient } from '@/lib/db/supabase';
import { createAuditLogEntry } from '@/lib/audit/auditService';
import type { AccountProfile } from '@/lib/validation/accountProfile';

const FIELDS = 'first_name, last_name, company_name, job_title';

export async function getOwnAccount(userId: string): Promise<AccountProfile> {
  const { data, error } = await createServerClient().from('profiles').select(FIELDS).eq('id', userId).single();
  if (error) throw new Error(`Failed to load account: ${error.message}`);
  return data as AccountProfile;
}

export async function updateOwnAccount(userId: string, input: AccountProfile): Promise<AccountProfile> {
  const before = await getOwnAccount(userId);

  const { data, error } = await createServerClient()
    .from('profiles')
    .update(input)
    .eq('id', userId)
    .select(FIELDS)
    .single();
  if (error) throw new Error(`Failed to update account: ${error.message}`);

  await createAuditLogEntry({
    user_id: userId,
    action: 'UPDATE',
    resource_type: 'profile',
    resource_id: userId,
    old_data: before,
    new_data: data,
  });

  return data as AccountProfile;
}
