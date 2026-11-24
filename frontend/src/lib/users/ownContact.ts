// Reads and writes the contact details (#125) on the caller's own profile row,
// on the service-role client: a trigger refuses these columns from a
// signed-in session, so this is the only way they change. Every change is
// written to the audit log. The client and the audit writer are passed in.

import type { createServerClient } from '@/lib/db/supabase';
import type { createAuditLogEntry } from '@/lib/audit/auditService';
import { CONTACT_COLUMNS, type AccountContact } from '@/lib/validation/accountContact';
import type { User } from './types';

type ServiceClient = ReturnType<typeof createServerClient>;
export type OwnIdentity = Pick<User, 'email' | 'first_name' | 'last_name'>;

export interface OwnContactDeps {
  db: ServiceClient;
  audit: typeof createAuditLogEntry;
}

const FIELDS = CONTACT_COLUMNS.join(', ');

export async function getOwnContact(db: ServiceClient, userId: string): Promise<AccountContact> {
  const { data, error } = await db.from('profiles').select(FIELDS).eq('id', userId).single();
  if (error) throw new Error(`Failed to load contact details: ${error.message}`);
  return data as unknown as AccountContact;
}

export async function getOwnIdentity(db: ServiceClient, userId: string): Promise<OwnIdentity | null> {
  const { data, error } = await db.from('profiles').select('email, first_name, last_name').eq('id', userId).maybeSingle();
  if (error) throw new Error(`Failed to load account identity: ${error.message}`);
  return data as OwnIdentity | null;
}

export async function updateOwnContact({ db, audit }: OwnContactDeps, userId: string, input: AccountContact): Promise<AccountContact> {
  const before = await getOwnContact(db, userId);
  const { data, error } = await db.from('profiles').update(input).eq('id', userId).select(FIELDS).single();
  if (error) throw new Error(`Failed to update contact details: ${error.message}`);

  await audit({ user_id: userId, action: 'UPDATE', resource_type: 'profile', resource_id: userId, old_data: before, new_data: data });
  return data as unknown as AccountContact;
}
