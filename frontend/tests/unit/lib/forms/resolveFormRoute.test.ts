import { describe, it, expect, vi, beforeEach } from 'vitest';

const { findFormBySlug, findSlugById } = vi.hoisted(() => ({ findFormBySlug: vi.fn(), findSlugById: vi.fn() }));
vi.mock('@/lib/forms/formRoutes', () => ({ findFormBySlug, findSlugById }));

import { resolveFormRoute } from '@/lib/forms/resolveFormRoute';

const OLD_ID = 'd6c25489-b960-442b-aeaf-a3063a3cb6b6';

describe('resolveFormRoute', () => {
  beforeEach(() => vi.clearAllMocks());

  it('resolves a slug to the form id', async () => {
    findFormBySlug.mockResolvedValue({ id: 'f1', slug: 'dicing' });
    expect(await resolveFormRoute('dicing')).toEqual({ kind: 'found', id: 'f1', slug: 'dicing' });
  });

  it('returns the form kind with a found slug', async () => {
    findFormBySlug.mockResolvedValue({ id: 'f1', slug: 'build-sheet', kind: 'flow' });
    expect(await resolveFormRoute('build-sheet')).toEqual({
      kind: 'found', id: 'f1', slug: 'build-sheet', formKind: 'flow',
    });
  });

  it('redirects an old id link to the slug URL instead of rendering it', async () => {
    findSlugById.mockResolvedValue('dicing');
    expect(await resolveFormRoute(OLD_ID)).toEqual({ kind: 'redirect', slug: 'dicing' });
    expect(findFormBySlug).not.toHaveBeenCalled();
  });

  it('reports not found for an unknown slug or id', async () => {
    findFormBySlug.mockResolvedValue(null);
    findSlugById.mockResolvedValue(null);
    expect(await resolveFormRoute('nope')).toEqual({ kind: 'not-found' });
    expect(await resolveFormRoute(OLD_ID)).toEqual({ kind: 'not-found' });
  });

  it('reports not found for an empty or malformed param without querying', async () => {
    expect(await resolveFormRoute('')).toEqual({ kind: 'not-found' });
    expect(await resolveFormRoute('Not A Slug!')).toEqual({ kind: 'not-found' });
    expect(findFormBySlug).not.toHaveBeenCalled();
  });
});
