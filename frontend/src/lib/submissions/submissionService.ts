// Submission service for admin management
// Part of Issue #15 - Implement Admin Submission Management

import { createServerClient } from '@/lib/db/supabase';
import { createAuditLogEntry } from '@/lib/audit/auditService';

import { buildSearchPattern } from './searchPattern';
import { companyFilterOf, noCompanyList } from './companyFilter';

const supabase = createServerClient();
import type {
  Submission,
  SubmissionWithUser,
  SubmissionFilters,
  SubmissionListResponse,
  UpdateSubmissionInput,
  BulkUpdateInput,
  SubmissionVersion,
  CustomerSubmission,
  CustomerSubmissionListResponse,
} from './types';

// Same shape as SubmissionFilters minus user_id and company: a customer's own user id is
// always supplied separately (the first argument below), never as a filter
// a caller could override.
type CustomerSubmissionFilters = Omit<SubmissionFilters, 'user_id' | 'company'>;

// Thrown when expectedVersion doesn't match the row's current version -
// someone else edited it first. currentSubmission is the latest row, so
// the caller can show the conflict (and let the user retry against it).
export class SubmissionConflictError extends Error {
  currentSubmission: Submission;

  constructor(currentSubmission: Submission) {
    super('Submission has been modified since you loaded it');
    this.name = 'SubmissionConflictError';
    this.currentSubmission = currentSubmission;
  }
}

export async function listSubmissions(
  filters: SubmissionFilters
): Promise<SubmissionListResponse> {
  const page = filters.page || 1;
  const limit = filters.limit || 50;
  const offset = (page - 1) * limit;
  const company = filters.company ? await companyFilterOf(supabase, filters.company) : undefined;
  if (company === null) return noCompanyList(page, limit);

  let query = supabase
    .from('build_sheets')
    .select('*', { count: 'exact' });

  if (company) {
    query = query.eq('company_id', company.id);
  }

  if (filters.status && filters.status.length > 0) {
    query = query.in('status', filters.status);
  }

  if (filters.user_id) {
    query = query.eq('user_id', filters.user_id);
  }

  if (filters.date_from) {
    query = query.gte('created_at', filters.date_from);
  }

  if (filters.date_to) {
    query = query.lte('created_at', filters.date_to);
  }

  if (filters.search) {
    // search_text is kept in sync by a trigger (form data plus review notes).
    query = query.ilike('search_text', buildSearchPattern(filters.search));
  }

  query = query
    .order('created_at', { ascending: false })
    .range(offset, offset + limit - 1);

  const { data, error, count } = await query;

  if (error) {
    throw new Error(error.message);
  }

  // Fetch user details for each submission
  const submissions: SubmissionWithUser[] = await Promise.all(
    (data || []).map(async ({ search_text: _search, ...item }: any) => {
      const { data: user } = await supabase
        .from('profiles')
        .select('email, role')
        .eq('id', item.user_id)
        .single();

      return {
        ...item,
        user_email: user?.email || '',
        user_role: user?.role || '',
      };
    })
  );

  return {
    submissions,
    total: count || 0,
    page,
    limit,
    totalPages: Math.ceil((count || 0) / limit),
    ...(company ? { company } : {}),
  };
}

// Strips the admin-internal fields a customer must never see (issue #13;
// overlaps #88). Applied in the app layer in addition to the database-level
// restriction (build_sheets_customer_view), so a customer never sees these
// fields even if a caller forgets to use the view.
function toCustomerSubmission(row: Record<string, any>): CustomerSubmission {
  const { review_notes: _reviewNotes, reviewed_by: _reviewedBy, search_text: _search, ...rest } = row;
  return rest as CustomerSubmission;
}

// Customer-scoped list (issue #13). filters.user_id is always set by the
// caller (the API route) to the signed-in user's own id - this function
// does not accept an arbitrary user_id from a client.
export async function listMySubmissions(
  userId: string,
  filters: CustomerSubmissionFilters
): Promise<CustomerSubmissionListResponse> {
  const page = filters.page || 1;
  const limit = filters.limit || 50;
  const offset = (page - 1) * limit;

  let query = supabase
    .from('build_sheets')
    .select('*', { count: 'exact' })
    .eq('user_id', userId);

  if (filters.status && filters.status.length > 0) {
    query = query.in('status', filters.status);
  }

  if (filters.date_from) {
    query = query.gte('created_at', filters.date_from);
  }

  if (filters.date_to) {
    query = query.lte('created_at', filters.date_to);
  }

  if (filters.search) {
    query = query.ilike('search_text', buildSearchPattern(filters.search));
  }

  query = query
    .order('created_at', { ascending: false })
    .range(offset, offset + limit - 1);

  const { data, error, count } = await query;

  if (error) {
    throw new Error(error.message);
  }

  return {
    submissions: (data || []).map(toCustomerSubmission),
    total: count || 0,
    page,
    limit,
    totalPages: Math.ceil((count || 0) / limit),
  };
}

// Customer-scoped detail read by reference (issue #13). Returns null both
// when the reference does not exist and when it belongs to another user, so
// a guessed reference never confirms a submission exists for someone else.
export async function getMySubmissionByReference(
  reference: string,
  userId: string
): Promise<CustomerSubmission | null> {
  const { data, error } = await supabase
    .from('build_sheets')
    .select('*')
    .eq('reference', reference)
    .eq('user_id', userId)
    .single();

  if (error) {
    if (error.code === 'PGRST116') {
      return null;
    }
    throw new Error(error.message);
  }

  if (!data) {
    return null;
  }

  return toCustomerSubmission(data);
}

async function findSubmission(column: 'id' | 'reference', value: string): Promise<SubmissionWithUser | null> {
  const { data, error } = await supabase
    .from('build_sheets')
    .select('*')
    .eq(column, value)
    .single();

  if (error) {
    if (error.code === 'PGRST116') {
      return null;
    }
    throw new Error(error.message);
  }

  if (!data) {
    return null;
  }

  // Fetch user details
  const { data: user } = await supabase
    .from('profiles')
    .select('email, role')
    .eq('id', data.user_id)
    .single();

  const { search_text: _search, ...row } = data as any;

  return {
    ...row,
    user_email: user?.email || '',
    user_role: user?.role || '',
  };
}

export async function getSubmission(id: string): Promise<SubmissionWithUser | null> {
  return findSubmission('id', id);
}

// Staff-scoped read by human-readable reference (page URLs never carry row ids).
export async function getSubmissionByReference(reference: string): Promise<SubmissionWithUser | null> {
  return findSubmission('reference', reference);
}

export async function updateSubmission(
  id: string,
  // rule_warnings is set by the server from the checked answers, never by the caller's request.
  input: UpdateSubmissionInput & Pick<Submission, 'rule_warnings'>,
  context: { editedBy: string; editReason?: string; expectedVersion: number }
): Promise<Submission> {
  const current = await getSubmission(id);
  if (!current) {
    throw new Error('Submission not found');
  }

  if (current.version !== context.expectedVersion) {
    throw new SubmissionConflictError(current);
  }

  const updateData: any = {
    ...input,
    version: current.version + 1,
    updated_at: new Date().toISOString(),
  };

  const { data, error } = await supabase
    .from('build_sheets')
    .update(updateData)
    .eq('id', id)
    .eq('version', context.expectedVersion)
    .select()
    .single();

  if (error) {
    if (error.code === 'PGRST116') {
      // The WHERE (id AND version) matched nothing - someone else updated
      // this row between our read above and this write.
      const latest = await getSubmission(id);
      if (!latest) {
        // Deleted while we were racing for it: nothing to show as a conflict.
        throw new Error('Submission not found');
      }
      throw new SubmissionConflictError(latest);
    }
    throw new Error(error.message);
  }

  await createAuditLogEntry({
    user_id: context.editedBy,
    action: 'UPDATE',
    resource_type: 'submission',
    resource_id: id,
    old_data: current,
    new_data: data,
  });

  if (input.form_data) {
    await createSubmissionVersion({
      submission_id: id,
      edited_by: context.editedBy,
      // A form_data edit always carries a reason (updateSubmissionSchema).
      edit_reason: context.editReason ?? '',
      old_data: current.form_data,
      new_data: data.form_data,
    });
  }

  return data;
}

export async function bulkUpdateSubmissions(input: BulkUpdateInput): Promise<void> {
  const updateData: any = {
    status: input.status,
    updated_at: new Date().toISOString(),
  };

  if (input.review_notes) {
    updateData.review_notes = input.review_notes;
  }

  const { error } = await supabase
    .from('build_sheets')
    .update(updateData)
    .in('id', input.ids);

  if (error) {
    throw new Error(error.message);
  }
}

export async function createSubmissionVersion(entry: {
  submission_id: string;
  edited_by: string;
  edit_reason: string;
  old_data: Record<string, any>;
  new_data: Record<string, any>;
}): Promise<void> {
  const { error } = await supabase.from('submission_versions').insert(entry);

  if (error) {
    throw new Error(error.message);
  }
}

export async function listSubmissionVersions(submissionId: string): Promise<SubmissionVersion[]> {
  const { data, error } = await supabase
    .from('submission_versions')
    .select('*')
    .eq('submission_id', submissionId)
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(error.message);
  }

  return data as SubmissionVersion[];
}
