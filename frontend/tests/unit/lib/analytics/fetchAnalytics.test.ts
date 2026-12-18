import { describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/db/authFetch', () => ({ authFetch: vi.fn() }));

import { fetchAnalytics } from '@/lib/analytics/fetchAnalytics';
import { authFetch } from '@/lib/db/authFetch';

describe('fetchAnalytics', () => {
  it('returns parsed JSON on success', async () => {
    const payload = { range: '30d', summary: {}, topErrors: [], fieldErrors: [], topCustomers: [] };
    vi.mocked(authFetch).mockResolvedValueOnce(new Response(JSON.stringify(payload), { status: 200 }));

    expect(await fetchAnalytics('30d')).toEqual(payload);
    expect(authFetch).toHaveBeenCalledWith('/api/admin/analytics?range=30d');
  });

  it('throws the server error message or a fallback when the response fails', async () => {
    vi.mocked(authFetch).mockResolvedValueOnce(new Response(JSON.stringify({ error: 'Forbidden' }), { status: 403 }));
    await expect(fetchAnalytics('7d')).rejects.toThrow('Forbidden');

    vi.mocked(authFetch).mockResolvedValueOnce(new Response('not json', { status: 500 }));
    await expect(fetchAnalytics('all')).rejects.toThrow('Failed to load analytics');
  });
});
