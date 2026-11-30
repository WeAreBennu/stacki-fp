import { describe, it, expect, vi } from 'vitest';

const mockPendingIds = vi.fn();
vi.mock('@/lib/editRequests/editRequestService', () => ({
  pendingEditRequestSubmissionIds: (...args: unknown[]) => mockPendingIds(...args),
}));

const { annotatePendingEditRequests } = await import('@/lib/submissions/annotatePendingEditRequests');

describe('annotatePendingEditRequests', () => {
  it('flags only the submissions with a pending request', async () => {
    mockPendingIds.mockResolvedValue(new Set(['s1']));

    const result = await annotatePendingEditRequests([
      { id: 's1' } as any,
      { id: 's2' } as any,
    ]);

    expect(result[0].pending_edit_request).toBe(true);
    expect(result[1].pending_edit_request).toBe(false);
  });

  it('returns the list unchanged when nothing is pending', async () => {
    mockPendingIds.mockResolvedValue(new Set());

    const submissions = [{ id: 's1' } as any];
    const result = await annotatePendingEditRequests(submissions);

    expect(result).toBe(submissions);
  });
});
