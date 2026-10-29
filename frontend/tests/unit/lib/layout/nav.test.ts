import { describe, expect, it } from 'vitest';
import { isCurrent, navFor, ROLE_LABELS } from '@/lib/layout/nav';

const hrefs = (links: { href: string }[]) => links.map((l) => l.href);

describe('navFor', () => {
  it('gives a client with a complete account their build sheets', () => {
    expect(hrefs(navFor({ role: 'client', profileComplete: true }))).toEqual(['/forms']);
  });

  it('gives a client who has not completed their account no links', () => {
    expect(navFor({ role: 'client', profileComplete: false })).toEqual([]);
  });

  it.each(['admin', 'developer'] as const)('gives %s the staff pages, ending with the form list', (role) => {
    expect(hrefs(navFor({ role, profileComplete: true }))).toEqual([
      '/admin', '/admin/submissions', '/admin/users', '/admin/audit', '/dev/forms',
    ]);
  });
});

describe('isCurrent', () => {
  it('marks the dashboard current only on /admin itself', () => {
    expect(isCurrent('/admin', '/admin')).toBe(true);
    expect(isCurrent('/admin', '/admin/')).toBe(true);
    expect(isCurrent('/admin', '/admin/users')).toBe(false);
  });

  it('marks a section current on its own page and the pages under it', () => {
    expect(isCurrent('/admin/users', '/admin/users')).toBe(true);
    expect(isCurrent('/dev/forms', '/dev/forms/all-field-types/edit')).toBe(true);
    expect(isCurrent('/forms', '/forms/build-sheet')).toBe(true);
  });

  it('does not match a path that only shares a prefix', () => {
    expect(isCurrent('/forms', '/formsx')).toBe(false);
    expect(isCurrent('/forms', '/dev/forms')).toBe(false);
  });

  it('treats the root path as itself', () => {
    expect(isCurrent('/forms', '/')).toBe(false);
  });
});

describe('ROLE_LABELS', () => {
  it('names every role', () => {
    expect(ROLE_LABELS).toEqual({ client: 'Client', admin: 'Admin', developer: 'Developer' });
  });
});
