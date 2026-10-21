// Audit service tests
// Part of Issue #16 - Create Audit Log Viewer

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { listAuditLogs, getAuditLog, calculateDiff } from '@/lib/audit/auditService';
import type { AuditFilters } from '@/lib/audit/types';

const { from } = vi.hoisted(() => ({ from: vi.fn() }));
vi.mock('@/lib/db/supabase', () => ({ createServerClient: () => ({ from }) }));

// Chainable PostgREST builder: every filter returns itself; awaiting it or
// calling single() resolves to `result`.
function builder(result: unknown) {
  const b: any = { then: (resolve: (v: unknown) => void) => resolve(result) };
  for (const m of ['select', 'eq', 'in', 'gte', 'lte', 'order', 'range']) b[m] = vi.fn(() => b);
  b.single = vi.fn(async () => result);
  return b;
}

const entry = {
  id: 'a1', user_id: 'u1', action: 'UPDATE', resource_type: 'submission', resource_id: 's1',
  old_data: { form_data: { die: { thickness: 150 } } }, new_data: null,
};

describe('auditService', () => {
  describe('calculateDiff', () => {
    it('should return empty array for null old and new data', () => {
      const result = calculateDiff(null, null);
      expect(result).toEqual([]);
    });

    it('should detect INSERT (all fields new)', () => {
      const newData = { name: 'John', email: 'john@example.com' };
      const result = calculateDiff(null, newData);
      
      expect(result).toHaveLength(2);
      expect(result).toContainEqual({
        field: 'name',
        old_value: null,
        new_value: 'John',
        changed: true,
      });
      expect(result).toContainEqual({
        field: 'email',
        old_value: null,
        new_value: 'john@example.com',
        changed: true,
      });
    });

    it('should detect DELETE (all fields removed)', () => {
      const oldData = { name: 'John', email: 'john@example.com' };
      const result = calculateDiff(oldData, null);
      
      expect(result).toHaveLength(2);
      expect(result).toContainEqual({
        field: 'name',
        old_value: 'John',
        new_value: null,
        changed: true,
      });
    });

    it('should detect UPDATE (changed fields only)', () => {
      const oldData = { name: 'John', email: 'john@example.com', age: 30 };
      const newData = { name: 'John', email: 'newemail@example.com', age: 31 };
      const result = calculateDiff(oldData, newData);
      
      // Should only return changed fields
      expect(result).toHaveLength(2);
      expect(result.find(d => d.field === 'name')).toBeUndefined();
      expect(result).toContainEqual({
        field: 'email',
        old_value: 'john@example.com',
        new_value: 'newemail@example.com',
        changed: true,
      });
      expect(result).toContainEqual({
        field: 'age',
        old_value: 30,
        new_value: 31,
        changed: true,
      });
    });

    it('should handle nested objects', () => {
      const oldData = { user: { name: 'John', age: 30 } };
      const newData = { user: { name: 'John', age: 31 } };
      const result = calculateDiff(oldData, newData);
      
      expect(result).toHaveLength(1);
      expect(result[0].field).toBe('user');
      expect(result[0].changed).toBe(true);
    });

    it('should handle arrays', () => {
      const oldData = { tags: ['a', 'b'] };
      const newData = { tags: ['a', 'b', 'c'] };
      const result = calculateDiff(oldData, newData);
      
      expect(result).toHaveLength(1);
      expect(result[0].field).toBe('tags');
      expect(result[0].changed).toBe(true);
    });

    it('should not return unchanged fields', () => {
      const oldData = { name: 'John', email: 'john@example.com' };
      const newData = { name: 'John', email: 'john@example.com' };
      const result = calculateDiff(oldData, newData);
      
      expect(result).toHaveLength(0);
    });

    it('should handle new fields added', () => {
      const oldData = { name: 'John' };
      const newData = { name: 'John', email: 'john@example.com' };
      const result = calculateDiff(oldData, newData);
      
      expect(result).toHaveLength(1);
      expect(result[0]).toEqual({
        field: 'email',
        old_value: undefined,
        new_value: 'john@example.com',
        changed: true,
      });
    });

    it('should handle fields removed', () => {
      const oldData = { name: 'John', email: 'john@example.com' };
      const newData = { name: 'John' };
      const result = calculateDiff(oldData, newData);
      
      expect(result).toHaveLength(1);
      expect(result[0]).toEqual({
        field: 'email',
        old_value: 'john@example.com',
        new_value: undefined,
        changed: true,
      });
    });
  });

  describe('listAuditLogs', () => {
    beforeEach(() => vi.clearAllMocks());

    it('returns an empty page with default pagination', async () => {
      from.mockReturnValue(builder({ data: [], error: null, count: 0 }));
      expect(await listAuditLogs({} as AuditFilters)).toEqual({ logs: [], total: 0, page: 1, limit: 50, totalPages: 0 });
    });

    it('applies every filter and joins the acting user', async () => {
      const list = builder({ data: [entry, { ...entry, id: 'a2', user_id: null }], error: null, count: 2 });
      from.mockReturnValueOnce(list).mockReturnValue(builder({ data: { email: 'x@y.z', role: 'admin' }, error: null }));

      const result = await listAuditLogs({
        user_id: 'u1', action: ['UPDATE'], resource_type: ['submission'],
        date_from: '2026-01-01T00:00:00Z', date_to: '2026-12-31T00:00:00Z', page: 2, limit: 1,
      });

      expect(list.in).toHaveBeenCalledWith('action', ['UPDATE']);
      expect(list.range).toHaveBeenCalledWith(1, 1);
      expect(result.logs[0]).toMatchObject({ user_email: 'x@y.z', user_role: 'admin' });
      expect(result.logs[0].old_data).toEqual({ form_data: { die: { thickness: 150 } } });
      expect(result.logs[1]).toMatchObject({ user_email: null, user_role: null });
      expect(result.totalPages).toBe(2);
    });

    it('treats a missing user profile or count as empty', async () => {
      from.mockReturnValueOnce(builder({ data: null, error: null, count: null }));
      expect((await listAuditLogs({})).total).toBe(0);
      from.mockReturnValueOnce(builder({ data: [entry], error: null, count: 1 })).mockReturnValue(builder({ data: null, error: null }));
      expect((await listAuditLogs({})).logs[0].user_email).toBeNull();
    });

    it('throws when the query fails', async () => {
      from.mockReturnValue(builder({ data: null, error: { message: 'boom' } }));
      await expect(listAuditLogs({})).rejects.toThrow('boom');
    });
  });

  describe('getAuditLog', () => {
    beforeEach(() => vi.clearAllMocks());

    it('returns null for a missing entry', async () => {
      from.mockReturnValue(builder({ data: null, error: { code: 'PGRST116', message: 'none' } }));
      expect(await getAuditLog('a1')).toBeNull();
      from.mockReturnValue(builder({ data: null, error: null }));
      expect(await getAuditLog('a1')).toBeNull();
    });

    it('throws on other errors', async () => {
      from.mockReturnValue(builder({ data: null, error: { code: 'XX', message: 'boom' } }));
      await expect(getAuditLog('a1')).rejects.toThrow('boom');
    });

    it('returns the entry with its acting user', async () => {
      from.mockReturnValueOnce(builder({ data: entry, error: null })).mockReturnValue(builder({ data: { email: 'x@y.z', role: 'admin' }, error: null }));
      const log = await getAuditLog('a1');
      expect(log).toMatchObject({ id: 'a1', user_email: 'x@y.z', user_role: 'admin' });
      expect(log?.old_data).toEqual({ form_data: { die: { thickness: 150 } } });
    });

    it('handles an entry with no acting user, or one whose profile is gone', async () => {
      from.mockReturnValueOnce(builder({ data: { ...entry, user_id: null }, error: null }));
      expect(await getAuditLog('a1')).toMatchObject({ user_email: null, user_role: null });
      from.mockReturnValueOnce(builder({ data: entry, error: null })).mockReturnValue(builder({ data: null, error: null }));
      expect(await getAuditLog('a1')).toMatchObject({ user_email: null, user_role: null });
    });
  });
});
