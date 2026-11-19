import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { SupabaseClient } from '@supabase/supabase-js';
import {
  InternalDataConflictError,
  getInternalData,
  saveInternalData,
} from '@/lib/submissions/internalDataService';
import { createAuditLogEntry } from '@/lib/audit/auditService';

vi.mock('@/lib/audit/auditService', () => ({ createAuditLogEntry: vi.fn() }));

type Result = { data: unknown; error: { code?: string; message: string } | null };

// A stand-in for the Supabase query builder: each terminal call (maybeSingle,
// single) returns the next queued result; the writes are recorded.
function fakeDb(results: Result[]) {
  const writes: Array<{ kind: string; row: unknown; filters: unknown[][] }> = [];
  const db = {
    from: vi.fn(() => {
      const filters: unknown[][] = [];
      let write: { kind: string; row: unknown } | null = null;
      const builder: Record<string, unknown> = {
        select: () => builder,
        eq: (...args: unknown[]) => { filters.push(args); return builder; },
        insert: (row: unknown) => { write = { kind: 'insert', row }; return builder; },
        update: (row: unknown) => { write = { kind: 'update', row }; return builder; },
        maybeSingle: async () => results.shift(),
        single: async () => {
          if (write) writes.push({ ...write, filters });
          return results.shift();
        },
      };
      return builder;
    }),
  };
  return { db: db as unknown as SupabaseClient, writes };
}

const context = { editedBy: 'admin-1', editReason: 'QP review', expectedVersion: 0 };
const data = { start: { qp_review: { signed_by: 'QP' } } };

beforeEach(() => vi.clearAllMocks());

describe('getInternalData', () => {
  it('returns version 0 and no data when nothing was saved', async () => {
    const { db } = fakeDb([{ data: null, error: null }]);
    expect(await getInternalData(db, 's1')).toEqual({ data: {}, version: 0 });
  });

  it('returns the saved data and version, and throws on a read error', async () => {
    const { db } = fakeDb([{ data: { data, version: 3 }, error: null }, { data: null, error: { message: 'down' } }]);
    expect(await getInternalData(db, 's1')).toEqual({ data, version: 3 });
    await expect(getInternalData(db, 's1')).rejects.toThrow('down');
  });
});

describe('saveInternalData', () => {
  it('inserts the first save as version 1 and audits it with the reason', async () => {
    const { db, writes } = fakeDb([{ data: null, error: null }, { data: { data, version: 1 }, error: null }]);
    expect(await saveInternalData(db, 's1', data, context)).toEqual({ data, version: 1 });
    expect(writes[0]).toMatchObject({ kind: 'insert', row: { build_sheet_id: 's1', data, version: 1, updated_by: 'admin-1' } });
    expect(createAuditLogEntry).toHaveBeenCalledWith({
      user_id: 'admin-1', action: 'UPDATE', resource_type: 'submission', resource_id: 's1',
      old_data: { internal_data: {}, internal_version: 0 },
      new_data: { internal_data: data, internal_version: 1, edit_reason: 'QP review' },
    });
  });

  it('updates the expected version', async () => {
    const { db, writes } = fakeDb([{ data: { data: {}, version: 2 }, error: null }, { data: { data, version: 3 }, error: null }]);
    await saveInternalData(db, 's1', data, { ...context, expectedVersion: 2 });
    expect(writes[0]).toMatchObject({ kind: 'update', row: { version: 3 }, filters: [['build_sheet_id', 's1'], ['version', 2]] });
  });

  it('refuses a stale version with the current record', async () => {
    const { db } = fakeDb([{ data: { data, version: 4 }, error: null }]);
    const error = await saveInternalData(db, 's1', {}, { ...context, expectedVersion: 2 }).catch((e) => e);
    expect(error).toBeInstanceOf(InternalDataConflictError);
    expect(error.current).toEqual({ data, version: 4 });
    expect(createAuditLogEntry).not.toHaveBeenCalled();
  });

  it('reports a write that lost a race as a conflict', async () => {
    const { db } = fakeDb([
      { data: null, error: null },
      { data: null, error: { code: '23505', message: 'duplicate' } },
      { data: { data, version: 1 }, error: null },
    ]);
    const error = await saveInternalData(db, 's1', {}, context).catch((e) => e);
    expect(error).toBeInstanceOf(InternalDataConflictError);
    expect(error.current.version).toBe(1);
  });

  it('throws other write errors', async () => {
    const { db } = fakeDb([{ data: null, error: null }, { data: null, error: { code: '500', message: 'boom' } }]);
    await expect(saveInternalData(db, 's1', {}, context)).rejects.toThrow('boom');
  });
});
