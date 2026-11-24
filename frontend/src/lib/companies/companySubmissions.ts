// A company's submissions (#199): the latest few for its page, and the link
// to the admin submissions list filtered by the company's slug.

import type { SubmissionListResponse } from '@/lib/submissions/types';
import { send, type CompanyFetcher } from './companyRequests';

export const RECENT_SUBMISSIONS = 5;

export const companySubmissionsUrl = (slug: string) => `/admin/submissions?company=${encodeURIComponent(slug)}`;

export const recentSubmissionsRequest = (fetcher: CompanyFetcher, slug: string) =>
  send<SubmissionListResponse>(
    fetcher,
    `/api/submissions?company=${encodeURIComponent(slug)}&limit=${RECENT_SUBMISSIONS}`,
    { method: 'GET' },
    'Could not load the submissions.',
  );
