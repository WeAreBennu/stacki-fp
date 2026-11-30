// Service for client edit requests (issue #88).
//
// Approving a request does not itself change the submission: the actual
// edit still goes through the existing audited staff edit path
// (submissionService.updateSubmission), with an edit reason that
// references the request. Resolving a request only records the decision.

import { createServerClient } from '@/lib/db/supabase';
import { createAuditLogEntry } from '@/lib/audit/auditService';
import type { EditRequest, CreateEditRequestInput, ResolveEditRequestInput } from './types';

const supabase = createServerClient();

export class EditRequestNotAllowedError extends Error {
  constructor(message = 'An edit request can only be made while the submission is awaiting review') {
    super(message);
    this.name = 'EditRequestNotAllowedError';
  }
}

export class EditRequestNotPendingError extends Error {
  constructor() {
    super('This request has already been resolved');
    this.name = 'EditRequestNotPendingError';
  }
}

export async function createEditRequest(input: CreateEditRequestInput): Promise<EditRequest> {
  const { data: submission, error: submissionError } = await supabase
    .from('build_sheets')
    .select('id, user_id, status')
    .eq('id', input.submissionId)
    .single();

  if (submissionError || !submission) {
    throw new Error('Submission not found');
  }
  if (submission.user_id !== input.requestedBy || submission.status !== 'submitted') {
    throw new EditRequestNotAllowedError();
  }

  const { data, error } = await supabase
    .from('submission_edit_requests')
    .insert({
      submission_id: input.submissionId,
      requested_by: input.requestedBy,
      message: input.message,
    })
    .select()
    .single();

  if (error) throw new Error(error.message);

  await createAuditLogEntry({
    user_id: input.requestedBy,
    action: 'INSERT',
    resource_type: 'submission_edit_request',
    resource_id: data.id,
    new_data: data,
  });

  return data as EditRequest;
}

export async function listEditRequestsForSubmission(submissionId: string): Promise<EditRequest[]> {
  const { data, error } = await supabase
    .from('submission_edit_requests')
    .select('*')
    .eq('submission_id', submissionId)
    .order('created_at', { ascending: false });

  if (error) throw new Error(error.message);
  return data as EditRequest[];
}

// Submission ids with at least one pending request, for the admin list's
// pending-indicator. Empty input returns no rows without a query.
export async function pendingEditRequestSubmissionIds(submissionIds: string[]): Promise<Set<string>> {
  if (submissionIds.length === 0) return new Set();

  const { data, error } = await supabase
    .from('submission_edit_requests')
    .select('submission_id')
    .eq('status', 'pending')
    .in('submission_id', submissionIds);

  if (error) throw new Error(error.message);
  return new Set((data ?? []).map((row) => row.submission_id as string));
}

export async function resolveEditRequest(
  requestId: string,
  input: ResolveEditRequestInput
): Promise<EditRequest> {
  const { data: current, error: currentError } = await supabase
    .from('submission_edit_requests')
    .select('*')
    .eq('id', requestId)
    .single();

  if (currentError || !current) {
    throw new Error('Edit request not found');
  }
  if (current.status !== 'pending') {
    throw new EditRequestNotPendingError();
  }

  const { data, error } = await supabase
    .from('submission_edit_requests')
    .update({
      status: input.status,
      resolved_by: input.resolvedBy,
      resolution_note: input.resolutionNote ?? null,
      resolved_at: new Date().toISOString(),
    })
    .eq('id', requestId)
    .select()
    .single();

  if (error) throw new Error(error.message);

  await createAuditLogEntry({
    user_id: input.resolvedBy,
    action: 'UPDATE',
    resource_type: 'submission_edit_request',
    resource_id: requestId,
    old_data: current,
    new_data: data,
  });

  return data as EditRequest;
}
