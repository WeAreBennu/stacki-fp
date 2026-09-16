// Audit service tests
// Part of Issue #16 - Create Audit Log Viewer

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { listAuditLogs, getAuditLog, calculateDiff } from '@/lib/audit/auditService';
import type { AuditFilters } from '@/lib/audit/types';

// Mock Supabase
vi.mock('@/lib/db/supabase', () => ({
  createServerClient: vi.fn(() => ({
    from: vi.fn(() => ({
      select: vi.fn(() => ({
        eq: vi.fn(() => ({
          single: vi.fn(() => ({ data: null, error: null })),
        })),
        in: vi.fn(() => ({
          in: vi.fn(() => ({
            gte: vi.fn(() => ({
              lte: vi.fn(() => ({
                order: vi.fn(() => ({
                  range: vi.fn(() => ({ data: [], error: null, count: 0 })),
                })),
              })),
            })),
          })),
        })),
        gte: vi.fn(() => ({
          lte: vi.fn(() => ({
            order: vi.fn(() => ({
              range: vi.fn(() => ({ data: [], error: null, count: 0 })),
            })),
          })),
        })),
        lte: vi.fn(() => ({
          order: vi.fn(() => ({
            range: vi.fn(() => ({ data: [], error: null, count: 0 })),
          })),
        })),
        order: vi.fn(() => ({
          range: vi.fn(() => ({ data: [], error: null, count: 0 })),
        })),
      })),
    })),
  })),
}));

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
    it('should return empty list with default pagination', async () => {
      const filters: AuditFilters = {};
      const result = await listAuditLogs(filters);
      
      expect(result.logs).toEqual([]);
      expect(result.total).toBe(0);
      expect(result.page).toBe(1);
      expect(result.limit).toBe(50);
      expect(result.totalPages).toBe(0);
    });
  });

  describe('getAuditLog', () => {
    it('should return null for non-existent log', async () => {
      const result = await getAuditLog('00000000-0000-0000-0000-000000000000');
      expect(result).toBeNull();
    });
  });
});
