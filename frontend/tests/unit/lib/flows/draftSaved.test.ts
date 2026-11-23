import { describe, it, expect } from 'vitest';
import { draftSavedHref, isDraftSaved, withoutDraftSaved } from '@/lib/flows/draftSaved';

describe('draftSaved', () => {
  it('builds the address that carries the saved flag', () => {
    expect(draftSavedHref('/submissions')).toBe('/submissions?saved=draft');
  });

  it('reads the saved flag from a query string', () => {
    expect(isDraftSaved('?saved=draft')).toBe(true);
    expect(isDraftSaved('?page=2&saved=draft')).toBe(true);
    expect(isDraftSaved('?saved=other')).toBe(false);
    expect(isDraftSaved('')).toBe(false);
  });

  it('drops only the saved flag from an address', () => {
    expect(withoutDraftSaved('/submissions', '?saved=draft', '')).toBe('/submissions');
    expect(withoutDraftSaved('/submissions', '?page=2&saved=draft', '#top')).toBe('/submissions?page=2#top');
  });
});
