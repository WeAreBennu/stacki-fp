import { describe, it, expect } from 'vitest';
import { buildSearchPattern } from '@/lib/submissions/searchPattern';

describe('buildSearchPattern', () => {
  it('wraps the term in wildcards', () => {
    expect(buildSearchPattern('abc')).toBe('%abc%');
  });

  it('escapes LIKE wildcards and the escape character', () => {
    expect(buildSearchPattern('50%_off\\')).toBe('%50\\%\\_off\\\\%');
  });

  it('keeps PostgREST syntax characters as plain text', () => {
    expect(buildSearchPattern('a,b)(.c')).toBe('%a,b)(.c%');
  });

  it('trims and caps the length', () => {
    expect(buildSearchPattern('  x  ')).toBe('%x%');
    expect(buildSearchPattern('y'.repeat(500))).toBe(`%${'y'.repeat(200)}%`);
  });
});
