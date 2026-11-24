// The Supabase I/O behind editUser, on the service-role client: profile
// reads and writes, the sign-in email through the admin API (confirmed at
// once, so the user signs in with it straight away), and the audit entry.

import type { createServerClient } from '@/lib/db/supabase';
import { createAuditLogEntry } from '@/lib/audit/auditService';
import { companyAssignable } from '@/lib/companies/companyQueries';
import type { EditUserDeps } from './editUser';
import type { User } from './types';

type ServiceClient = ReturnType<typeof createServerClient>;

// GoTrue's code for an email another sign-in already uses.
const EMAIL_EXISTS = 'email_exists';

export function editUserDeps(supabase: ServiceClient): EditUserDeps {
  return {
    async getProfile(id) {
      const { data, error } = await supabase.from('profiles').select('*').eq('id', id).maybeSingle();
      if (error) throw new Error(`Failed to get user: ${error.message}`);
      return data as User | null;
    },

    async emailTaken(email, exceptId) {
      const { data, error } = await supabase.from('profiles').select('id').eq('email', email).neq('id', exceptId).limit(1);
      if (error) throw new Error(`Failed to check email: ${error.message}`);
      return data.length > 0;
    },

    async setAuthEmail(id, email) {
      const { error } = await supabase.auth.admin.updateUserById(id, { email, email_confirm: true });
      if (!error) return 'ok';
      if (error.code === EMAIL_EXISTS) return 'taken';
      throw new Error(`Failed to change sign-in email: ${error.message}`);
    },

    async updateProfile(id, changes) {
      const { data, error } = await supabase.from('profiles').update(changes).eq('id', id).select().single();
      if (error) return { ok: false, code: error.code ?? '', message: error.message };
      return { ok: true, user: data as User };
    },

    companyAssignable: (companyId) => companyAssignable(supabase, companyId),

    audit: ({ actorId, userId, old, new: next }) =>
      createAuditLogEntry({
        user_id: actorId,
        action: 'UPDATE',
        resource_type: 'user',
        resource_id: userId,
        old_data: old,
        new_data: next,
      }),
  };
}
