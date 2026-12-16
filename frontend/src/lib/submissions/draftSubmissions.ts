// Reads live in-progress drafts from form_drafts in the submission shape used
// by the portal's dashboard and submission lists.

import { createServerClient } from '@/lib/db/supabase';
import { companyFilterOf } from './companyFilter';
import type { CustomerSubmission, SubmissionFilters, SubmissionWithUser } from './types';

const supabase = createServerClient();

interface DraftRow {
  id: string;
  form_id: string;
  user_id: string;
  data: Record<string, any> | null;
  module_revisions: Record<string, number> | null;
  flow_version: number | null;
  created_at: string;
  updated_at: string;
  last_saved_at: string | null;
}

interface DraftFormMeta {
  slug: string | null;
  name: string | null;
  document_number: string | null;
  document_revision: string | null;
}

interface DraftProfileMeta {
  email: string | null;
  role: string | null;
  company_id: string | null;
}

async function fetchFormMeta(formId: string): Promise<DraftFormMeta | null> {
  const { data } = await supabase
    .from('form_schemas')
    .select('slug, name, document_number, document_revision')
    .eq('id', formId)
    .maybeSingle();
  return (data as DraftFormMeta | null) ?? null;
}

async function fetchProfileMeta(userId: string): Promise<DraftProfileMeta | null> {
  const { data } = await supabase
    .from('profiles')
    .select('email, role, company_id')
    .eq('id', userId)
    .maybeSingle();
  return (data as DraftProfileMeta | null) ?? null;
}

function matchesSearch(search: string | undefined, parts: unknown[]): boolean {
  if (!search) return true;
  const needle = search.toLowerCase();
  const haystack = parts
    .map((part) => (typeof part === 'string' ? part : JSON.stringify(part ?? '')))
    .join(' ')
    .toLowerCase();
  return haystack.includes(needle);
}

function toCustomerDraft(row: DraftRow, form: DraftFormMeta | null): CustomerSubmission {
  const savedAt = row.last_saved_at || row.updated_at || row.created_at;
  return {
    id: row.id,
    user_id: row.user_id,
    form_id: null,
    form_schema_id: row.form_id,
    status: 'draft',
    form_data: row.data ?? {},
    reference: '',
    document_number: form?.document_number ?? null,
    document_revision: form?.document_revision ?? null,
    version: 0,
    module_revisions: row.module_revisions ?? null,
    flow_version: row.flow_version ?? null,
    is_live_draft: true,
    resume_href: form?.slug ? `/forms/${form.slug}` : '/forms',
    created_at: savedAt,
    updated_at: savedAt,
  };
}

function toAdminDraft(
  row: DraftRow,
  form: DraftFormMeta | null,
  profile: DraftProfileMeta | null,
): SubmissionWithUser {
  return {
    ...toCustomerDraft(row, form),
    review_notes: null,
    reviewed_by: null,
    user_email: profile?.email ?? '',
    user_role: profile?.role ?? '',
  };
}

async function queryDraftRows(filters: {
  user_id?: string;
  date_from?: string;
  date_to?: string;
}): Promise<DraftRow[]> {
  let query = supabase.from('form_drafts').select('*');
  if (filters.user_id) query = query.eq('user_id', filters.user_id);
  if (filters.date_from) query = query.gte('last_saved_at', filters.date_from);
  if (filters.date_to) query = query.lte('last_saved_at', filters.date_to);

  const { data, error } = await query.order('last_saved_at', { ascending: false });
  if (error) throw new Error(error.message);
  return (data as DraftRow[] | null) ?? [];
}

export async function listDraftSubmissions(
  filters: SubmissionFilters,
): Promise<SubmissionWithUser[]> {
  const company = filters.company ? await companyFilterOf(supabase, filters.company) : undefined;
  if (company === null) return [];

  const rows = await queryDraftRows(filters);
  if (rows.length === 0) return [];

  const enriched = await Promise.all(
    rows.map(async (row) => {
      const [form, profile] = await Promise.all([
        fetchFormMeta(row.form_id),
        fetchProfileMeta(row.user_id),
      ]);
      return { row, form, profile };
    }),
  );

  return enriched
    .filter(({ row, form, profile }) => {
      if (company && profile?.company_id !== company.id) return false;
      return matchesSearch(filters.search, [
        row.data,
        profile?.email,
        form?.name,
        form?.document_number,
        form?.document_revision,
      ]);
    })
    .map(({ row, form, profile }) => toAdminDraft(row, form, profile));
}

export async function listMyDraftSubmissions(
  userId: string,
  filters: Omit<SubmissionFilters, 'user_id' | 'company'>,
): Promise<CustomerSubmission[]> {
  const rows = await queryDraftRows({ ...filters, user_id: userId });
  if (rows.length === 0) return [];

  const enriched = await Promise.all(
    rows.map(async (row) => ({ row, form: await fetchFormMeta(row.form_id) })),
  );

  return enriched
    .filter(({ row, form }) =>
      matchesSearch(filters.search, [
        row.data,
        form?.name,
        form?.document_number,
        form?.document_revision,
      ]),
    )
    .map(({ row, form }) => toCustomerDraft(row, form));
}

export async function getDraftSubmission(id: string): Promise<SubmissionWithUser | null> {
  const { data, error } = await supabase
    .from('form_drafts')
    .select('*')
    .eq('id', id)
    .maybeSingle();

  if (error) throw new Error(error.message);
  if (!data) return null;

  const row = data as DraftRow;
  const [form, profile] = await Promise.all([
    fetchFormMeta(row.form_id),
    fetchProfileMeta(row.user_id),
  ]);
  return toAdminDraft(row, form, profile);
}
