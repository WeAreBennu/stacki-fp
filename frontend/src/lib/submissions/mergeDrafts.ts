// Combines submitted build sheets with live drafts from form_drafts so
// lists and dashboards count and paginate both together.

import type { SubmissionStatus } from './types';

export function shouldIncludeDrafts(status?: SubmissionStatus[]): boolean {
  return !status || status.length === 0 || status.includes('draft');
}

export interface PagedList<T> {
  submissions: T[];
  total: number;
  page: number;
  limit: number;
}

export function mergeSubmissionsAndDrafts<T extends { created_at: string }>(
  submissionResult: PagedList<T>,
  drafts: T[],
): PagedList<T> & { totalPages: number } {
  const { page, limit } = submissionResult;
  const offset = (page - 1) * limit;
  const combined = [...submissionResult.submissions, ...drafts].sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
  );
  const total = submissionResult.total + drafts.length;

  return {
    submissions: combined.slice(offset, offset + limit),
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
  };
}
