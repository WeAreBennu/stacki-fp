import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { loadDashboard, QUEUE_STATUSES, RECENT_COUNT } from '@/lib/admin/dashboard';

const authFetchMock = vi.fn();
vi.mock('@/lib/db/authFetch', () => ({
  authFetch: (...args: unknown[]) => authFetchMock(...args),
}));

const fetchMock = vi.fn();
const ok = (body: unknown) => ({ ok: true, json: async () => body });
const page = (total: number, submissions: unknown[] = []) => ok({ submissions, total, page: 1, limit: 1, totalPages: 1 });

const TOTALS: Record<string, number> = { submitted: 3, under_review: 1, approved: 2, rejected: 0, draft: 4 };

function routeApi(overrides: Record<string, unknown> = {}) {
  authFetchMock.mockImplementation(async (url: string) => {
    const [path, query = ''] = url.split('?');
    if (path in overrides) return overrides[path];
    if (path === '/api/users') return ok([{ is_active: true }, { is_active: false }, { is_active: true }]);
    const status = new URLSearchParams(query).get('status');
    return status ? page(TOTALS[status]) : page(10, [{ id: 'newest' }]);
  });
}

describe('loadDashboard', () => {
  beforeEach(() => {
    authFetchMock.mockReset();
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
    fetchMock.mockResolvedValue({ json: async () => ({ status: 'healthy' }) });
  });

  afterEach(() => vi.unstubAllGlobals());

  it('counts users, submissions overall and per status, and returns the newest rows', async () => {
    routeApi();
    const data = await loadDashboard();

    expect(data.users).toEqual({ total: 3, active: 2 });
    expect(data.submissions.total).toBe(10);
    expect(data.submissions.byStatus).toEqual(TOTALS);
    expect(data.recent).toEqual([{ id: 'newest' }]);
    expect(data.health).toBe('healthy');
  });

  it('asks for the newest rows and a one-row page per status', async () => {
    routeApi();
    await loadDashboard();

    const urls = authFetchMock.mock.calls.map(([url]) => url);
    expect(urls).toContain(`/api/submissions?page=1&limit=${RECENT_COUNT}`);
    for (const status of QUEUE_STATUSES) {
      expect(urls).toContain(`/api/submissions?page=1&limit=1&status=${status}`);
    }
  });

  it.each([
    ['degraded', { status: 'degraded' }],
    ['unhealthy', { status: 'unhealthy' }],
    ['unhealthy', { status: 'maintenance' }],
    ['unhealthy', {}],
  ])('reports %s health for %j', async (expected, body) => {
    routeApi();
    fetchMock.mockResolvedValue({ json: async () => body });
    expect((await loadDashboard()).health).toBe(expected);
  });

  it('treats an unreadable health response as unhealthy', async () => {
    routeApi();
    fetchMock.mockRejectedValue(new Error('offline'));
    expect((await loadDashboard()).health).toBe('unhealthy');
  });

  it('fails when the users list cannot be loaded', async () => {
    routeApi({ '/api/users': { ok: false } });
    await expect(loadDashboard()).rejects.toThrow('Failed to load users');
  });

  it('fails when the submissions cannot be loaded', async () => {
    routeApi({ '/api/submissions': { ok: false } });
    await expect(loadDashboard()).rejects.toThrow('Failed to load submissions');
  });
});
