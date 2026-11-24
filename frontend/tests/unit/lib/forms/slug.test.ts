import { describe, it, expect, vi } from 'vitest';
import { slugify, uniqueSlug, isUuid } from '@/lib/forms/slug';

describe('slugify', () => {
  it('turns a form name into a lowercase, hyphenated slug', () => {
    expect(slugify('Back Grinding Build Sheet')).toBe('back-grinding-build-sheet');
  });

  it('drops punctuation and collapses separators', () => {
    expect(slugify('  OCPP / OMPP -- (v2)!  ')).toBe('ocpp-ompp-v2');
    expect(slugify('Dicing_Sheet.final')).toBe('dicing-sheet-final');
  });

  it('transliterates accents instead of dropping the letters', () => {
    expect(slugify('Die Größe über Café')).toBe('die-grosse-uber-cafe');
  });

  it('caps the length at 80 characters without a trailing hyphen', () => {
    const slug = slugify(`${'a'.repeat(79)} b`);
    expect(slug.length).toBeLessThanOrEqual(80);
    expect(slug.endsWith('-')).toBe(false);
  });

  it('falls back to "form" when nothing usable is left', () => {
    expect(slugify('!!!')).toBe('form');
    expect(slugify('')).toBe('form');
    expect(slugify('!!!', 'company')).toBe('company');
  });
});

describe('uniqueSlug', () => {
  it('returns the base slug when it is free', async () => {
    expect(await uniqueSlug('dicing', async () => false)).toBe('dicing');
  });

  it('appends the first free numeric suffix when taken', async () => {
    const taken = new Set(['dicing', 'dicing-2']);
    const isTaken = vi.fn(async (s: string) => taken.has(s));
    expect(await uniqueSlug('dicing', isTaken)).toBe('dicing-3');
    expect(isTaken).toHaveBeenCalledTimes(3);
  });

  it('gives up after 100 attempts instead of looping forever', async () => {
    await expect(uniqueSlug('x', async () => true)).rejects.toThrow('No free slug');
  });
});

describe('isUuid', () => {
  it('recognises database ids so old id links can be redirected', () => {
    expect(isUuid('d6c25489-b960-442b-aeaf-a3063a3cb6b6')).toBe(true);
    expect(isUuid('back-grinding-build-sheet')).toBe(false);
  });
});
