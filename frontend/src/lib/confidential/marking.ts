// The export-control marking shown on every ITAR controlled form and
// submission. Admins can change the wording (app_settings.itar_marking);
// if it is missing or unreadable the standard wording is used, so
// controlled output is never shown unmarked.

import { createServerClient } from '@/lib/db/supabase';
import { createAuditLogEntry } from '@/lib/audit/auditService';
import { DEFAULT_ITAR_MARKING } from './markingText';

const KEY = 'itar_marking';

export { DEFAULT_ITAR_MARKING };

async function readMarking(): Promise<string | null> {
  const { data, error } = await createServerClient().from('app_settings').select('value').eq('key', KEY).maybeSingle();
  return error || !data ? null : data.value;
}

export async function getItarMarking(): Promise<string> {
  return (await readMarking()) ?? DEFAULT_ITAR_MARKING;
}

export async function setItarMarking(value: string, userId: string): Promise<string> {
  const before = await readMarking();

  const { data, error } = await createServerClient()
    .from('app_settings')
    .upsert({ key: KEY, value, updated_by: userId, updated_at: new Date().toISOString() })
    .select('value')
    .single();
  if (error) throw new Error(`Failed to save marking: ${error.message}`);

  await createAuditLogEntry({
    user_id: userId,
    action: 'UPDATE',
    resource_type: 'setting',
    resource_id: null,
    old_data: { key: KEY, value: before },
    new_data: { key: KEY, value: data.value },
  });

  return data.value;
}
