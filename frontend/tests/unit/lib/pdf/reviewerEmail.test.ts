import { describe, it, expect, vi, beforeEach } from 'vitest';

const { from } = vi.hoisted(() => ({ from: vi.fn() }));
vi.mock('@/lib/db/supabase', () => ({ createServerClient: () => ({ from }) }));

import { lookupReviewerEmail } from '@/lib/pdf/reviewerEmail';

function builder(result: unknown) {
  const b: Record<string, unknown> = {};
  for (const m of ['select', 'eq']) b[m] = vi.fn(() => b);
  b.single = vi.fn(async () => result);
  return b as Record<string, ReturnType<typeof vi.fn>>;
}

describe('lookupReviewerEmail', () => {
  beforeEach(() => vi.clearAllMocks());

  it('returns null without a lookup when there is no reviewer', async () => {
    expect(await lookupReviewerEmail(null)).toBeNull();
    expect(await lookupReviewerEmail(undefined)).toBeNull();
    expect(from).not.toHaveBeenCalled();
  });

  it('resolves the reviewer id to their email', async () => {
    const q = builder({ data: { email: 'reviewer@qp.example' }, error: null });
    from.mockReturnValue(q);

    expect(await lookupReviewerEmail('user-1')).toBe('reviewer@qp.example');
    expect(from).toHaveBeenCalledWith('profiles');
    expect(q.select).toHaveBeenCalledWith('email');
    expect(q.eq).toHaveBeenCalledWith('id', 'user-1');
  });

  it('returns null when the profile cannot be found', async () => {
    from.mockReturnValue(builder({ data: null, error: { message: 'not found' } }));
    expect(await lookupReviewerEmail('ghost')).toBeNull();
  });
});
