// Types for client edit requests (issue #88): a client asks QP to change a
// submitted build sheet instead of editing it directly.

export type EditRequestStatus = 'pending' | 'approved' | 'declined';

export interface EditRequest {
  id: string;
  submission_id: string;
  requested_by: string;
  message: string;
  status: EditRequestStatus;
  resolved_by: string | null;
  resolution_note: string | null;
  created_at: string;
  resolved_at: string | null;
}

export interface CreateEditRequestInput {
  submissionId: string;
  requestedBy: string;
  message: string;
}

export interface ResolveEditRequestInput {
  status: 'approved' | 'declined';
  resolvedBy: string;
  resolutionNote?: string;
}
