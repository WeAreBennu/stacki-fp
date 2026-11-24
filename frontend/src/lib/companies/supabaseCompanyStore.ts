// The CompanyStore of the app: the companies table on the service-role
// client (the API routes check the caller is an admin first), and the audit
// log. Users of a company are the profiles pointing at it; its submissions
// are the build sheets made for it (build_sheets.company_id, #199).

import type { createServerClient } from '@/lib/db/supabase';
import { createAuditLogEntry } from '@/lib/audit/auditService';
import type { CompanyStore, CompanyWrite } from './store';
import type { Company } from './types';

type ServiceClient = ReturnType<typeof createServerClient>;
type Reply = { data: unknown; error: { code?: string; message: string } | null };

function toWrite({ data, error }: Reply): CompanyWrite {
  if (error) return { ok: false, code: error.code ?? '', message: error.message };
  return { ok: true, company: data as Company };
}

function rows<T>({ data, error }: Reply, action: string): T {
  if (error) throw new Error(`Failed to ${action}: ${error.message}`);
  return data as T;
}

export function supabaseCompanyStore(supabase: ServiceClient): CompanyStore {
  const companies = () => supabase.from('companies');

  return {
    find: async (id) => rows<Company | null>(await companies().select('*').eq('id', id).maybeSingle(), 'get company'),

    slugTaken: async (slug) =>
      rows<{ id: string }[]>(await companies().select('id').eq('slug', slug).limit(1), 'check slug').length > 0,

    insert: async (row) => toWrite(await companies().insert(row).select().single()),

    update: async (id, changes) => toWrite(await companies().update(changes).eq('id', id).select().single()),

    async remove(id) {
      const { error } = await companies().delete().eq('id', id);
      return error ? { ok: false, code: error.code ?? '', message: error.message } : { ok: true };
    },

    async usage(id) {
      const users = rows<{ id: string }[]>(await supabase.from('profiles').select('id').eq('company_id', id), 'count users');
      const { count, error } = await supabase.from('build_sheets').select('id', { count: 'exact', head: true }).eq('company_id', id);
      if (error) throw new Error(`Failed to count submissions: ${error.message}`);
      return { users: users.length, submissions: count ?? 0 };
    },

    isMember: async (companyId, userId) =>
      rows<{ id: string } | null>(
        await supabase.from('profiles').select('id').eq('id', userId).eq('company_id', companyId).maybeSingle(),
        'check the company user',
      ) !== null,

    audit: ({ actorId, action, companyId, old, new: next }) =>
      createAuditLogEntry({
        user_id: actorId,
        action,
        resource_type: 'company',
        resource_id: companyId,
        old_data: old,
        new_data: next,
      }),
  };
}
