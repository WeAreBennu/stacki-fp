// Submission types for admin management
// Part of Issue #15 - Implement Admin Submission Management

export type SubmissionStatus = 
  | 'draft' 
  | 'submitted' 
  | 'processing' 
  | 'completed';

export interface Submission {
  id: string;
  user_id: string;
  status: SubmissionStatus;
  form_data: Record<string, any>;
  notes: string | null;
  created_at: string;
  updated_at: string;
  submitted_at: string | null;
}

export interface SubmissionWithUser extends Submission {
  user_email: string;
  user_role: string;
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
  notes?: string;
  form_data?: Record<string, any>;
}

export interface BulkUpdateInput {
  ids: string[];
  status: SubmissionStatus;
  notes?: string;
}
