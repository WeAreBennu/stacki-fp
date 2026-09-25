// Sets or revokes a user's US person verification (22 CFR 120.62). Only
// reachable through the admin-only API: the database refuses the change
// from any direct Supabase call (guard_us_person_columns trigger).
// Records who verified and when, and audits every change.

import { createServerClient } from '@/lib/db/supabase';
import { createAuditLogEntry } from '@/lib/audit/auditService';

const FIELDS = 'id, us_person_verified, us_person_verified_by, us_person_verified_at';

export interface UsPersonStatus {
  id: string;
  us_person_verified: boolean;
  us_person_verified_by: string | null;
  us_person_verified_at: string | null;
}

export async function setUsPersonVerified(userId: string, verified: boolean, adminId: string): Promise<UsPersonStatus> {
  const supabase = createServerClient();

  const { data: before, error: readError } = await supabase.from('profiles').select(FIELDS).eq('id', userId).single();
  if (readError) {
    throw new Error(readError.code === 'PGRST116' ? 'User not found' : `Failed to load user: ${readError.message}`);
  }

  const { data, error } = await supabase
    .from('profiles')
    .update({
      us_person_verified: verified,
      us_person_verified_by: verified ? adminId : null,
      us_person_verified_at: verified ? new Date().toISOString() : null,
    })
    .eq('id', userId)
    .select(FIELDS)
    .single();
  if (error) throw new Error(`Failed to update US person status: ${error.message}`);

  await createAuditLogEntry({
    user_id: adminId,
    action: 'UPDATE',
    resource_type: 'user',
    resource_id: userId,
    old_data: before,
    new_data: data,
  });

  return data as UsPersonStatus;
}
