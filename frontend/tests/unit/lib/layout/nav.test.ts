import { describe, expect, it } from 'vitest';
import { accountLinkFor, isCurrent, navFor, ROLE_LABELS, logoHref } from '@/lib/layout/nav';
import { syncNav } from '@/lib/layout/syncNav';

const hrefs = (links: { href: string }[]) => links.map((l) => l.href);

describe('navFor', () => {
  it('gives a client with a complete account their build sheet and submissions', () => {
    expect(hrefs(navFor({ role: 'client', profileComplete: true, mustChangePassword: false }))).toEqual(['/forms', '/submissions']);
  });

  it('gives a client who has not completed their account no links', () => {
    expect(navFor({ role: 'client', profileComplete: false, mustChangePassword: false })).toEqual([]);
  });

  it('gives anyone who must choose a new password no links', () => {
    expect(navFor({ role: 'admin', profileComplete: true, mustChangePassword: true })).toEqual([]);
    expect(navFor({ role: 'client', profileComplete: true, mustChangePassword: true })).toEqual([]);
  });

  it('gives an admin the staff pages, including direct build sheet access, ending with the form list', () => {
    expect(hrefs(navFor({ role: 'admin', profileComplete: true, mustChangePassword: false }))).toEqual([
      '/admin', '/admin/submissions', '/admin/analytics', '/forms', '/admin/users', '/admin/companies', '/admin/audit', '/admin/api-keys', '/dev/forms',
    ]);
  });

  it('gives a developer the staff pages without Users, Companies or API keys (admins manage them)', () => {
    expect(hrefs(navFor({ role: 'developer', profileComplete: true, mustChangePassword: false }))).toEqual([
      '/admin', '/admin/submissions', '/forms', '/admin/audit', '/dev/forms',
    ]);
  });
});

describe('accountLinkFor', () => {
  it('links every signed-in role with a finished account to My account', () => {
    for (const role of ['client', 'admin', 'developer'] as const) {
      expect(accountLinkFor({ role, profileComplete: true, mustChangePassword: false })).toEqual({ href: '/account', label: 'My account' });
    }
  });

  it('gives no link to someone who must finish the account step first', () => {
    expect(accountLinkFor({ role: 'client', profileComplete: false, mustChangePassword: false })).toBeNull();
    expect(accountLinkFor({ role: 'admin', profileComplete: true, mustChangePassword: true })).toBeNull();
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

describe('syncNav', () => {
  it('moves the current mark onto the link for this path and leaves the others idle', () => {
    document.body.innerHTML = `
      <a href="/admin">QP</a>
      <nav aria-label="Site">
        <a href="/admin" class="border-band-foreground font-semibold text-band-foreground" aria-current="page">Dashboard</a>
        <a href="/admin/users" class="border-transparent text-band-muted">Users</a>
      </nav>`;

    syncNav(document.body, '/admin/users');

    const nav = document.querySelector('nav')!;
    const dashboard = nav.querySelector<HTMLAnchorElement>('a[href="/admin"]')!;
    const users = nav.querySelector<HTMLAnchorElement>('a[href="/admin/users"]')!;
    expect(dashboard.hasAttribute('aria-current')).toBe(false);
    expect(dashboard.className).toBe('border-transparent text-band-muted');
    expect(users.getAttribute('aria-current')).toBe('page');
    expect(users.className).toBe('border-band-foreground font-semibold text-band-foreground');
    expect(document.querySelector('body > a')?.getAttribute('aria-current')).toBeNull();
  });

  it('marks the My account link current on its page and clears it elsewhere', () => {
    document.body.innerHTML = `
      <nav aria-label="Site"><a href="/forms">Build sheet</a></nav>
      <a href="/account" data-account-link>My account</a>`;
    const account = document.querySelector<HTMLAnchorElement>('[data-account-link]')!;

    syncNav(document.body, '/account');
    expect(account.getAttribute('aria-current')).toBe('page');

    syncNav(document.body, '/forms');
    expect(account.hasAttribute('aria-current')).toBe(false);
    expect(document.querySelector('nav a')?.getAttribute('aria-current')).toBe('page');
  });

  it('does nothing on a page without the site nav', () => {
    document.body.innerHTML = '<a href="/admin" aria-current="page">QP</a>';
    syncNav(document.body, '/admin/users');
    expect(document.querySelector('a')?.getAttribute('aria-current')).toBe('page');
  });
});

describe('ROLE_LABELS', () => {
  it('names every role', () => {
    expect(ROLE_LABELS).toEqual({ client: 'Client', admin: 'Admin', developer: 'Developer' });
  });
});

describe('logoHref', () => {
  const finished = { profileComplete: true, mustChangePassword: false };

  it('opens the dashboard for admins and developers', () => {
    expect(logoHref({ ...finished, role: 'admin' })).toBe('/admin');
    expect(logoHref({ ...finished, role: 'developer' })).toBe('/admin');
  });

  it('opens the build sheet for clients, who have no dashboard', () => {
    expect(logoHref({ ...finished, role: 'client' })).toBe('/forms');
  });

  it('opens the account page while the account step is unfinished', () => {
    expect(logoHref({ role: 'client', profileComplete: false, mustChangePassword: false })).toBe('/auth/signup');
    expect(logoHref({ role: 'admin', profileComplete: true, mustChangePassword: true })).toBe('/auth/signup');
  });

  it('opens the site root when signed out', () => {
    expect(logoHref(null)).toBe('/');
  });
});
