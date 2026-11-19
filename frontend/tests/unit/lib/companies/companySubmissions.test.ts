import { describe, expect, it, vi } from 'vitest';
import { companySubmissionsUrl, recentSubmissionsRequest } from '@/lib/companies/companySubmissions';

describe('companySubmissions (#199)', () => {
  it('links the submissions list by slug', () => {
    expect(companySubmissionsUrl('acme-inc')).toBe('/admin/submissions?company=acme-inc');
  });

  it('reads the latest submissions of the company', async () => {
    const fetcher = vi.fn(async () => ({ ok: true, json: async () => ({ total: 0 }) }));
    expect(await recentSubmissionsRequest(fetcher, 'acme-inc')).toEqual({ ok: true, data: { total: 0 } });
    expect(fetcher).toHaveBeenCalledWith('/api/submissions?company=acme-inc&limit=5', { method: 'GET' });
  });
});
