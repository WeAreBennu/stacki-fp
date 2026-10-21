import { describe, it, expect, vi, beforeEach } from 'vitest';

const { from, slugTaken } = vi.hoisted(() => ({ from: vi.fn(), slugTaken: vi.fn() }));
vi.mock('@/lib/db/supabase', () => ({ createServerClient: () => ({ from }) }));
vi.mock('@/lib/forms/formRoutes', () => ({ slugTaken }));

import { createFormSchema } from '@/lib/forms/formService';

const row = (slug: string) => ({
  id: 'f1', name: 'Dicing Sheet', slug, description: null, version: 1,
  schema: { steps: [] }, created_at: 't', updated_at: 't', created_by: 'u1',
});

function insertBuilder(result: unknown) {
  const b: Record<string, unknown> = {};
  b.insert = vi.fn(() => b);
  b.select = vi.fn(() => b);
  b.single = vi.fn(async () => result);
  return b as Record<string, ReturnType<typeof vi.fn>>;
}

const input = { name: 'Dicing Sheet', description: undefined, version: 1, steps: [], created_by: 'u1' };

describe('createFormSchema', () => {
  beforeEach(() => vi.clearAllMocks());

  it('stores a slug generated from the name and returns it', async () => {
    slugTaken.mockResolvedValue(false);
    const q = insertBuilder({ data: row('dicing-sheet'), error: null });
    from.mockReturnValue(q);

    const created = await createFormSchema(input);

    expect(q.insert).toHaveBeenCalledWith(expect.objectContaining({ name: 'Dicing Sheet', slug: 'dicing-sheet' }));
    expect(created.slug).toBe('dicing-sheet');
  });

  it('picks the next free slug when the name is already used', async () => {
    slugTaken.mockImplementation(async (s: string) => s === 'dicing-sheet');
    const q = insertBuilder({ data: row('dicing-sheet-2'), error: null });
    from.mockReturnValue(q);

    await createFormSchema(input);

    expect(q.insert).toHaveBeenCalledWith(expect.objectContaining({ slug: 'dicing-sheet-2' }));
  });

  it('inserts documentNumber and documentRevision when provided', async () => {
    slugTaken.mockResolvedValue(false);
    const q = insertBuilder({ data: { ...row('dicing-sheet'), document_number: 'FM-1234', document_revision: 'A' }, error: null });
    from.mockReturnValue(q);

    const created = await createFormSchema({ ...input, documentNumber: 'FM-1234', documentRevision: 'A' });

    expect(q.insert).toHaveBeenCalledWith(
      expect.objectContaining({ document_number: 'FM-1234', document_revision: 'A' })
    );
    expect(created.documentNumber).toBe('FM-1234');
    expect(created.documentRevision).toBe('A');
  });

  it('throws when the insert fails', async () => {
    slugTaken.mockResolvedValue(false);
    from.mockReturnValue(insertBuilder({ data: null, error: { message: 'duplicate key' } }));
    await expect(createFormSchema(input)).rejects.toThrow('duplicate key');
  });
});
