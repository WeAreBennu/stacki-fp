// Numbers for the admin dashboard, read from the same APIs the admin pages
// use: /api/users, /api/submissions (its `total`, per status and overall,
// plus the newest few rows) and /api/health.

import { authFetch } from '@/lib/db/authFetch';
import type { SubmissionListResponse, SubmissionStatus, SubmissionWithUser } from '@/lib/submissions/types';

export type HealthStatus = 'healthy' | 'degraded' | 'unhealthy';

// Queue order: what needs a person first, then outcomes, then drafts.
export const QUEUE_STATUSES: SubmissionStatus[] = ['submitted', 'under_review', 'approved', 'rejected', 'draft'];

export const STATUS_LABELS: Record<SubmissionStatus, string> = {
  submitted: 'Submitted',
  under_review: 'Under review',
  approved: 'Approved',
  rejected: 'Rejected',
  draft: 'Draft',
};

export const RECENT_COUNT = 5;

export interface DashboardData {
  users: { total: number; active: number };
  submissions: { total: number; byStatus: Record<SubmissionStatus, number> };
  recent: SubmissionWithUser[];
  health: HealthStatus;
}

async function submissionPage(query: Record<string, string>): Promise<SubmissionListResponse> {
  const response = await authFetch(`/api/submissions?${new URLSearchParams(query)}`);
  if (!response.ok) throw new Error('Failed to load submissions');
  return response.json();
}

// /api/health answers 503 with a JSON body when something is down; anything
// unreadable counts as unhealthy rather than failing the whole dashboard.
async function healthStatus(): Promise<HealthStatus> {
  try {
    const body = await (await fetch('/api/health')).json();
    return body.status === 'healthy' || body.status === 'degraded' ? body.status : 'unhealthy';
  } catch {
    return 'unhealthy';
  }
}

export async function loadDashboard(): Promise<DashboardData> {
  const [usersResponse, latest, statusPages, health] = await Promise.all([
    authFetch('/api/users'),
    submissionPage({ page: '1', limit: String(RECENT_COUNT) }),
    Promise.all(QUEUE_STATUSES.map((status) => submissionPage({ page: '1', limit: '1', status }))),
    healthStatus(),
  ]);
  if (!usersResponse.ok) throw new Error('Failed to load users');
  const users: Array<{ is_active: boolean }> = await usersResponse.json();

  const byStatus = Object.fromEntries(
    QUEUE_STATUSES.map((status, i) => [status, statusPages[i].total]),
  ) as Record<SubmissionStatus, number>;

  return {
    users: { total: users.length, active: users.filter((u) => u.is_active).length },
    submissions: { total: latest.total, byStatus },
    recent: latest.submissions,
    health,
  };
}
