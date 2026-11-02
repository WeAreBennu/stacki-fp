import { pageCacheKey, readPageCache, writePageCache } from '@/lib/layout/pageCache';
import type { SubmissionWithUser } from '@/lib/submissions/types';

export interface SubmissionListSnapshot {
  submissions: SubmissionWithUser[];
  total: number;
  totalPages: number;
}

// The cached view is the one the URL opens: page 1 and no typed search.
// Status chips that match the URL are part of that view.
export function isDefaultListView(
  page: number,
  text: string,
  status: readonly string[],
  urlStatus: readonly string[],
): boolean {
  return page === 1 && text === '' && status.join(',') === urlStatus.join(',');
}

export function readSubmissionList(pathname: string, search: string): SubmissionListSnapshot | undefined {
  return readPageCache<SubmissionListSnapshot>(pageCacheKey(pathname, search));
}

export function writeSubmissionList(pathname: string, search: string, snapshot: SubmissionListSnapshot): void {
  writePageCache(pageCacheKey(pathname, search), snapshot);
}
