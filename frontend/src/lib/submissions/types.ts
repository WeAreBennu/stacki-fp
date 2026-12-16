// Submission types for admin management
// Part of Issue #15 - Implement Admin Submission Management

import type { FlowWarning } from '@/lib/flows/validateFlowSubmission';
import type { ModulePins, ModuleSchemas } from '@/lib/flows/types';
import type { InternalDetail } from './internalDetail';
import type { FlowSectionView } from '@/lib/flows/flowSectionsView';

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
  // Stable, unique, human-readable identifier (issue #13): never the row id.
  // Backfilled for every row by the reference migration, so always present.
  reference: string;
  // Snapshot of the form schema's document number/revision at submission
  // time (see submit_form_and_clear_draft). Null for legacy submissions.
  document_number?: string | null;
  document_revision?: string | null;
  version: number;
  // Flow submissions: the module revisions the order was pinned to.
  module_revisions?: ModulePins | null;
  flow_version?: number | null;
  // Rule warnings still showing at submit, computed on the server (#118).
  rule_warnings?: FlowWarning[];
  // True for in-progress drafts loaded from form_drafts (not build_sheets).
  is_live_draft?: boolean;
  // Where the user resumes an in-progress draft, e.g. /forms/build-sheet.
  resume_href?: string;
  created_at: string;
  updated_at: string;
}

export interface SubmissionWithUser extends Submission {
  user_email: string;
  user_role: string;
  // Set on the detail view: group toggle labels by "step.group", then toggle id.
  toggle_labels?: Record<string, Record<string, string>>;
  // Set on the detail view of a flow submission: its sections by flow order.
  flow_sections?: FlowSectionView[];
  // Set on the detail view of a flow submission (#251): the modules it
  // was pinned to, as the client was asked them, for the form-data editor.
  flow_edit_modules?: ModuleSchemas;
  // Set on the detail view of a flow submission: its internal (QP only)
  // answers, their version and the sections QP can edit (#121).
  internal?: InternalDetail;
  // Set on the admin list (issue #88): true when a client edit request on
  // this submission is still pending.
  pending_edit_request?: boolean;
}

// What a customer may see about their own submission (issue #13): the
// internal review fields never appear in this type, so it is a compile-time
// guard against accidentally returning them from a customer-facing route.
export type CustomerSubmission = Omit<Submission, 'review_notes' | 'reviewed_by'>;

export interface CustomerSubmissionListResponse {
  submissions: CustomerSubmission[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface SubmissionFilters {
  search?: string;
  status?: SubmissionStatus[];
  user_id?: string;
  // A company slug (#199): only the submissions made for that company.
  company?: string;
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
  // Set when the list is filtered by company: that company, or null when
  // the slug names none.
  company?: { id: string; name: string; slug: string } | null;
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
