import { describe, it, expect } from 'vitest';
import { calculateDiff } from '@/lib/audit/diffCalculator';

describe('calculateDiff (client-safe diffCalculator)', () => {
  it('returns no diff when there is neither old nor new data', () => {
    expect(calculateDiff(null, null)).toEqual([]);
  });

  it('marks every field as new for an INSERT', () => {
    expect(calculateDiff(null, { name: 'Wafer A', qty: 3 })).toEqual([
      { field: 'name', old_value: null, new_value: 'Wafer A', changed: true },
      { field: 'qty', old_value: null, new_value: 3, changed: true },
    ]);
  });

  it('marks every field as removed for a DELETE', () => {
    expect(calculateDiff({ name: 'Wafer A', qty: 3 }, null)).toEqual([
      { field: 'name', old_value: 'Wafer A', new_value: null, changed: true },
      { field: 'qty', old_value: 3, new_value: null, changed: true },
    ]);
  });

  it('returns only changed, added and removed fields for an UPDATE', () => {
    const diff = calculateDiff(
      { name: 'Wafer A', qty: 3, tags: ['a'], dropped: true },
      { name: 'Wafer A', qty: 4, tags: ['a'], added: 'x' }
    );
    expect(diff).toEqual([
      { field: 'qty', old_value: 3, new_value: 4, changed: true },
      { field: 'dropped', old_value: true, new_value: undefined, changed: true },
      { field: 'added', old_value: undefined, new_value: 'x', changed: true },
    ]);
  });

  it('compares nested values by content, not by reference', () => {
    expect(calculateDiff({ dims: { w: 1 } }, { dims: { w: 1 } })).toEqual([]);
    expect(calculateDiff({ dims: { w: 1 } }, { dims: { w: 2 } })).toEqual([
      { field: 'dims', old_value: { w: 1 }, new_value: { w: 2 }, changed: true },
    ]);
  });
});
