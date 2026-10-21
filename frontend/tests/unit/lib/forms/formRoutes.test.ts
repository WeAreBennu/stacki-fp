import { describe, it, expect, vi, beforeEach } from 'vitest';

const { from } = vi.hoisted(() => ({ from: vi.fn() }));
vi.mock('@/lib/db/supabase', () => ({ createServerClient: () => ({ from }) }));

import { findFormBySlug, findSlugById, slugTaken } from '@/lib/forms/formRoutes';

function builder(result: unknown) {
  const b: Record<string, unknown> = {};
  for (const m of ['select', 'eq', 'is']) b[m] = vi.fn(() => b);
  b.maybeSingle = vi.fn(async () => result);
  return b as Record<string, ReturnType<typeof vi.fn>>;
}

describe('formRoutes', () => {
  beforeEach(() => vi.clearAllMocks());

  it('finds a live form by slug', async () => {
    const q = builder({ data: { id: 'f1', slug: 'dicing', kind: 'form' }, error: null });
    from.mockReturnValue(q);
    expect(await findFormBySlug('dicing')).toEqual({ id: 'f1', slug: 'dicing', kind: 'form' });
    expect(from).toHaveBeenCalledWith('form_schemas');
    expect(q.select).toHaveBeenCalledWith('id, slug, kind');
    expect(q.eq).toHaveBeenCalledWith('slug', 'dicing');
    expect(q.is).toHaveBeenCalledWith('deleted_at', null);
  });

  it('returns null for an unknown slug', async () => {
    from.mockReturnValue(builder({ data: null, error: null }));
    expect(await findFormBySlug('nope')).toBeNull();
  });

  it('finds the slug for an old id link', async () => {
    const q = builder({ data: { id: 'f1', slug: 'dicing' }, error: null });
    from.mockReturnValue(q);
    expect(await findSlugById('f1')).toBe('dicing');
    expect(q.eq).toHaveBeenCalledWith('id', 'f1');
  });

  it('returns null when the id does not exist', async () => {
    from.mockReturnValue(builder({ data: null, error: null }));
    expect(await findSlugById('f9')).toBeNull();
  });

  it('checks slug uniqueness across all forms, including deleted ones', async () => {
    const q = builder({ data: { id: 'f1' }, error: null });
    from.mockReturnValue(q);
    expect(await slugTaken('dicing')).toBe(true);
    expect(q.is).not.toHaveBeenCalled();
    from.mockReturnValue(builder({ data: null, error: null }));
    expect(await slugTaken('free')).toBe(false);
  });

  it('throws when the lookup fails', async () => {
    from.mockReturnValue(builder({ data: null, error: { message: 'down' } }));
    await expect(findFormBySlug('x')).rejects.toThrow('down');
  });
});
