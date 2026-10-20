// Submission types for admin management
// Part of Issue #15 - Implement Admin Submission Management

// Matches the real build_sheets_status_check constraint
// (supabase/migrations/20260915151261_update_build_sheets_table.sql) -
// this previously said 'processing'/'completed', which aren't valid
// values in the database at all.
export type SubmissionStatus =
  | 'draft'
  | 'submitted'
  | 'under_review'
  | 'approved'
  | 'rejected';

export interface Submission {
  id: string;
  user_id: string;
  form_id: string | null;
  form_schema_id: string | null;
  status: SubmissionStatus;
  form_data: Record<string, any>;
  review_notes: string | null;
  reviewed_by: string | null;
  version: number;
  // The form had a confidential field: values encrypted, US persons only.
  itar_controlled: boolean;
  created_at: string;
  updated_at: string;
}

export interface SubmissionWithUser extends Submission {
  user_email: string;
  user_role: string;
  // Set on the detail view: which "step.field" keys are confidential, and
  // the marking to show when the submission is ITAR controlled.
  confidential_fields?: string[];
  itar_marking?: string;
  // Set on the detail view: group toggle labels by "step.group", then toggle id.
  toggle_labels?: Record<string, Record<string, string>>;
}

export interface SubmissionFilters {
  search?: string;
  status?: SubmissionStatus[];
  user_id?: string;
  date_from?: string;
  date_to?: string;
  page?: number;
  limit?: number;
  // Set by the API from the caller, never from the query string.
  include_controlled?: boolean;
}

export interface SubmissionListResponse {
  submissions: SubmissionWithUser[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface UpdateSubmissionInput {
  status?: SubmissionStatus;
  review_notes?: string;
  form_data?: Record<string, any>;
}

export interface BulkUpdateInput {
  ids: string[];
  status: SubmissionStatus;
  review_notes?: string;
}

export interface SubmissionVersion {
  id: string;
  submission_id: string;
  edited_by: string;
  edit_reason: string;
  old_data: Record<string, any>;
  new_data: Record<string, any>;
  created_at: string;
}
