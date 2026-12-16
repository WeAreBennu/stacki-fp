import { describe, it, expect } from 'vitest';
import {
  shouldIncludeDrafts,
  mergeSubmissionsAndDrafts,
} from '@/lib/submissions/mergeDrafts';

interface Row {
  id: string;
  created_at: string;
}

const row = (id: string, created_at: string): Row => ({ id, created_at });

describe('shouldIncludeDrafts', () => {
  it('returns true when no status filter is set', () => {
    expect(shouldIncludeDrafts(undefined)).toBe(true);
    expect(shouldIncludeDrafts([])).toBe(true);
  });

  it('returns true when draft is among the requested statuses', () => {
    expect(shouldIncludeDrafts(['draft'])).toBe(true);
    expect(shouldIncludeDrafts(['submitted', 'draft'])).toBe(true);
  });

  it('returns false when status filters exclude draft', () => {
    expect(shouldIncludeDrafts(['submitted'])).toBe(false);
    expect(shouldIncludeDrafts(['under_review', 'approved'])).toBe(false);
  });
});

describe('mergeSubmissionsAndDrafts', () => {
  it('merges drafts and submissions newest first and updates totals', () => {
    const result = mergeSubmissionsAndDrafts(
      {
        submissions: [row('s1', '2026-10-01T10:00:00Z'), row('s2', '2026-10-03T10:00:00Z')],
        total: 2,
        page: 1,
        limit: 50,
      },
      [row('d1', '2026-10-02T10:00:00Z')],
    );

    expect(result.submissions.map((r) => r.id)).toEqual(['s2', 'd1', 's1']);
    expect(result.total).toBe(3);
    expect(result.totalPages).toBe(1);
  });

  it('paginates cleanly across merged rows', () => {
    const result = mergeSubmissionsAndDrafts(
      {
        submissions: [
          row('s3', '2026-10-04T10:00:00Z'),
          row('s2', '2026-10-02T10:00:00Z'),
          row('s1', '2026-10-01T10:00:00Z'),
        ],
        total: 3,
        page: 2,
        limit: 2,
      },
      [row('d1', '2026-10-03T10:00:00Z')],
    );

    expect(result.submissions.map((r) => r.id)).toEqual(['s2', 's1']);
    expect(result.total).toBe(4);
    expect(result.page).toBe(2);
    expect(result.limit).toBe(2);
    expect(result.totalPages).toBe(2);
  });

  it('returns zero totalPages when both lists are empty', () => {
    const result = mergeSubmissionsAndDrafts(
      { submissions: [], total: 0, page: 1, limit: 50 },
      [],
    );

    expect(result.submissions).toEqual([]);
    expect(result.total).toBe(0);
    expect(result.totalPages).toBe(0);
  });
});
