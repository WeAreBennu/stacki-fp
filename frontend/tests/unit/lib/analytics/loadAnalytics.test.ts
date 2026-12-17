import { describe, expect, it } from 'vitest';
import { loadAnalytics, type AnalyticsDbClient } from '@/lib/analytics/loadAnalytics';

type TableResult = { data: any[] | null; error: { message: string } | null };

function mockClient(results: Record<string, TableResult>) {
  const calls: Array<{ table: string; op: string; args: unknown[] }> = [];
  const client: AnalyticsDbClient = {
    from: (table: string) => ({
      select: (columns: string) => {
        calls.push({ table, op: 'select', args: [columns] });
        const res = Promise.resolve(results[table] ?? { data: [], error: null });
        return {
          then: res.then.bind(res),
          gte: (col: string, val: string) => {
            calls.push({ table, op: 'gte', args: [col, val] });
            return res;
          },
          in: (col: string, vals: string[]) => {
            calls.push({ table, op: 'in', args: [col, vals] });
            return res;
          },
        };
      },
    }),
  };
  return { client, calls };
}

describe('loadAnalytics', () => {
  const now = new Date('2026-12-17T00:00:00.000Z');

  it('filters by created_at for bounded ranges and skips profile/company lookups when empty', async () => {
    const { client, calls } = mockClient({
      build_sheets: { data: null, error: null },
      form_drafts: { data: [], error: null },
      form_validation_events: { data: [], error: null },
    });

    const data = await loadAnalytics(client, '7d', now);

    expect(data.summary.submittedCount).toBe(0);
    expect(calls.filter((c) => c.op === 'gte')).toEqual([
      { table: 'build_sheets', op: 'gte', args: ['created_at', '2026-12-10T00:00:00.000Z'] },
      { table: 'form_drafts', op: 'gte', args: ['created_at', '2026-12-10T00:00:00.000Z'] },
      { table: 'form_validation_events', op: 'gte', args: ['created_at', '2026-12-10T00:00:00.000Z'] },
    ]);
    expect(calls.some((c) => c.table === 'profiles' || c.table === 'companies')).toBe(false);
  });

  it('loads profiles and companies for submitted rows and omits gte for all time', async () => {
    const { client, calls } = mockClient({
      build_sheets: {
        data: [
          { user_id: 'u1', company_id: 'c1', status: 'submitted', created_at: '2026-12-15T10:00:00Z', started_at: null, submitted_at: null },
          { user_id: 'u2', company_id: null, status: 'submitted', created_at: '2026-12-16T10:00:00Z', started_at: null, submitted_at: null },
          { user_id: 'u3', company_id: null, status: 'draft', created_at: '2026-12-16T10:00:00Z', started_at: null, submitted_at: null },
        ],
        error: null,
      },
      form_drafts: { data: [{ created_at: '2026-12-16T11:00:00Z' }], error: null },
      form_validation_events: { data: [{ field_key: 'qty', error_message: 'Required' }], error: null },
      profiles: {
        data: [
          { id: 'u1', email: 'a@acme.com', first_name: 'Ada', last_name: null, company_id: 'c1' },
          { id: 'u2', email: 'b@beta.com', first_name: 'Bea', last_name: null, company_id: 'c2' },
        ],
        error: null,
      },
      companies: {
        data: [
          { id: 'c1', name: 'Acme', slug: 'acme' },
          { id: 'c2', name: 'Beta', slug: 'beta' },
        ],
        error: null,
      },
    });

    const data = await loadAnalytics(client, 'all');

    expect(calls.some((c) => c.op === 'gte')).toBe(false);
    expect(calls.find((c) => c.table === 'profiles' && c.op === 'in')?.args).toEqual(['id', ['u1', 'u2']]);
    expect(calls.find((c) => c.table === 'companies' && c.op === 'in')?.args).toEqual(['id', ['c1', 'c2']]);
    expect(data.summary.submittedCount).toBe(2);
    expect(data.summary.draftCount).toBe(2);
    expect(data.topCustomers).toHaveLength(2);
  });

  it('throws when a primary or lookup query fails, and handles null lookup data', async () => {
    const primaryErr = mockClient({ build_sheets: { data: null, error: { message: 'boom' } } });
    await expect(loadAnalytics(primaryErr.client, '30d', now)).rejects.toThrow('boom');

    const lookupErr = mockClient({
      build_sheets: {
        data: [{ user_id: 'u1', company_id: null, status: 'submitted', created_at: '2026-12-15T10:00:00Z', started_at: null, submitted_at: null }],
        error: null,
      },
      profiles: { data: null, error: { message: 'profiles failed' } },
    });
    await expect(loadAnalytics(lookupErr.client, '30d', now)).rejects.toThrow('profiles failed');

    const nullLookup = mockClient({
      build_sheets: {
        data: [{ user_id: 'u1', company_id: 'c1', status: 'submitted', created_at: '2026-12-15T10:00:00Z', started_at: null, submitted_at: null }],
        error: null,
      },
      profiles: { data: null, error: null },
      companies: { data: null, error: null },
    });
    const res = await loadAnalytics(nullLookup.client, '30d', now);
    expect(res.topCustomers[0].label).toBe('Unknown customer');
  });
});
