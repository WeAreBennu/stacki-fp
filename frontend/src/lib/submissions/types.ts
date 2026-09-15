// Submission types for admin management
// Part of Issue #15 - Implement Admin Submission Management

export type SubmissionStatus = 
  | 'draft' 
  | 'submitted' 
  | 'under_review' 
  | 'approved' 
  | 'rejected';

export interface Submission {
  id: string;
  user_id: string;
  status: SubmissionStatus;
  form_data: Record<string, any>;
  reviewed_by: string | null;
  review_notes: string | null;
  created_at: string;
  updated_at: string;
  submitted_at: string | null;
}

export interface SubmissionWithUser extends Submission {
  user_email: string;
  user_role: string;
  reviewer_email: string | null;
}

export interface SubmissionFilters {
  search?: string;
  status?: SubmissionStatus[];
  user_id?: string;
  date_from?: string;
  date_to?: string;
  page?: number;
  limit?: number;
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
