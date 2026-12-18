export const ANALYTICS_RANGES = ['7d', '30d', '90d', 'all'] as const;
export type AnalyticsRange = (typeof ANALYTICS_RANGES)[number];

export interface AnalyticsSummary {
  submittedCount: number;
  draftCount: number;
  startedCount: number;
  completionRate: number | null;
  averageCompletionSeconds: number | null;
  timedSubmissionCount: number;
}

export interface ValidationErrorStat {
  fieldKey: string;
  errorMessage: string;
  count: number;
}

export interface FieldErrorStat {
  fieldKey: string;
  count: number;
  topMessage: string;
}

export interface CustomerSubmissionStat {
  label: string;
  companySlug: string | null;
  submissionCount: number;
  lastSubmittedAt: string;
}

export interface AnalyticsData {
  range: AnalyticsRange;
  summary: AnalyticsSummary;
  topErrors: ValidationErrorStat[];
  fieldErrors: FieldErrorStat[];
  topCustomers: CustomerSubmissionStat[];
}

export interface BuildSheetMetricRow {
  user_id: string;
  company_id: string | null;
  status: string;
  created_at: string;
  started_at: string | null;
  submitted_at: string | null;
}

export interface DraftMetricRow {
  created_at: string;
}

export interface ValidationEventRow {
  field_key: string;
  error_message: string;
}

export interface CompanyLabelRow {
  id: string;
  name: string;
  slug: string;
}

export interface ProfileLabelRow {
  id: string;
  email: string;
  first_name: string | null;
  last_name: string | null;
  company_id: string | null;
}
