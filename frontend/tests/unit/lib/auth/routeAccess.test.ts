import { describe, it, expect } from 'vitest';
import { routeAccess, homeFor } from '@/lib/auth/routeAccess';

const client = { role: 'client' as const, profileComplete: true, mustChangePassword: false };
const newClient = { role: 'client' as const, profileComplete: false, mustChangePassword: false };
const admin = { role: 'admin' as const, profileComplete: true, mustChangePassword: false };
const dev = { role: 'developer' as const, profileComplete: true, mustChangePassword: false };

describe('forced password change', () => {
  const tempClient = { ...client, mustChangePassword: true };
  const tempAdmin = { ...admin, mustChangePassword: true };

  it('makes the account page home until a new password is chosen, for clients and staff alike', () => {
    expect(homeFor(tempClient)).toBe('/auth/signup');
    expect(homeFor(tempAdmin)).toBe('/auth/signup');
  });

  it('opens the account page and holds every guarded page behind it', () => {
    for (const user of [tempClient, tempAdmin]) {
      expect(routeAccess('/auth/signup', user)).toBeNull();
      for (const path of ['/forms', '/admin/users', '/dev/forms', '/dev/forms/x/edit']) {
        expect(routeAccess(path, user)).toBe('/auth/signup');
      }
    }
  });

  it('leaves public pages and the API alone', () => {
    expect(routeAccess('/auth/login', tempAdmin)).toBeNull();
    expect(routeAccess('/api/profile', tempAdmin)).toBeNull();
  });
});

describe('homeFor', () => {
  it('sends clients to /forms, or to the account page until it is complete', () => {
    expect(homeFor(client)).toBe('/forms');
    expect(homeFor(newClient)).toBe('/auth/signup');
  });

  it('sends admins to user management and developers to the dashboard', () => {
    expect(homeFor(admin)).toBe('/admin/users');
    expect(homeFor(dev)).toBe('/admin');
  });
});

describe('routeAccess', () => {
  it('allows public pages for everyone', () => {
    for (const path of ['/', '/auth/login', '/auth/callback', '/404']) {
      expect(routeAccess(path, null)).toBeNull();
    }
  });

  describe('/auth/signup (account completion)', () => {
    it('sends signed-out visitors to login: it is not a public signup', () => {
      expect(routeAccess('/auth/signup', null)).toBe('/auth/login');
    });

    it('is open only to a signed-in client with an incomplete profile', () => {
      expect(routeAccess('/auth/signup', newClient)).toBeNull();
    });

    it('sends completed clients and staff to their home page', () => {
      expect(routeAccess('/auth/signup', client)).toBe('/forms');
      expect(routeAccess('/auth/signup', admin)).toBe('/admin/users');
    });
  });

  describe('/forms', () => {
    it('requires sign-in', () => {
      expect(routeAccess('/forms', null)).toBe('/auth/login');
      expect(routeAccess('/forms/abc', null)).toBe('/auth/login');
    });

    it('sends a client with an incomplete profile to the account page first', () => {
      expect(routeAccess('/forms', newClient)).toBe('/auth/signup');
      expect(routeAccess('/forms/abc', newClient)).toBe('/auth/signup');
    });

    it('allows completed clients and staff', () => {
      expect(routeAccess('/forms/abc', client)).toBeNull();
      expect(routeAccess('/forms', admin)).toBeNull();
    });
  });

  describe('/submissions', () => {
    it('requires sign-in', () => {
      expect(routeAccess('/submissions', null)).toBe('/auth/login');
      expect(routeAccess('/submissions/abc', null)).toBe('/auth/login');
    });

    it('sends a client with an incomplete profile to the account page first', () => {
      expect(routeAccess('/submissions', newClient)).toBe('/auth/signup');
      expect(routeAccess('/submissions/abc', newClient)).toBe('/auth/signup');
    });

    it('allows completed clients and staff', () => {
      expect(routeAccess('/submissions/abc', client)).toBeNull();
      expect(routeAccess('/submissions', admin)).toBeNull();
    });
  });

  describe('/admin', () => {
    it('requires sign-in', () => {
      expect(routeAccess('/admin', null)).toBe('/auth/login');
    });

    it('sends clients to their own home page', () => {
      expect(routeAccess('/admin/users', client)).toBe('/forms');
      expect(routeAccess('/admin', newClient)).toBe('/auth/signup');
    });

    it('allows admin and developer', () => {
      expect(routeAccess('/admin/audit', admin)).toBeNull();
      expect(routeAccess('/admin/submissions', dev)).toBeNull();
    });

    it('keeps user management for admins: developers go to their dashboard', () => {
      expect(routeAccess('/admin/users', admin)).toBeNull();
      expect(routeAccess('/admin/users', dev)).toBe('/admin');
      expect(routeAccess('/admin/users/anything', dev)).toBe('/admin');
      expect(routeAccess('/admin/users', null)).toBe('/auth/login');
      expect(routeAccess('/admin/companies/acme', admin)).toBeNull();
      expect(routeAccess('/admin/companies', dev)).toBe('/admin');
    });

    it('keeps API keys for admins: developers go to their dashboard', () => {
      expect(routeAccess('/admin/api-keys', admin)).toBeNull();
      expect(routeAccess('/admin/api-keys', dev)).toBe('/admin');
      expect(routeAccess('/admin/api-keys', null)).toBe('/auth/login');
    });

    it('keeps analytics for admins: developers go to their dashboard', () => {
      expect(routeAccess('/admin/analytics', admin)).toBeNull();
      expect(routeAccess('/admin/analytics', dev)).toBe('/admin');
      expect(routeAccess('/admin/analytics', client)).toBe('/forms');
      expect(routeAccess('/admin/analytics', null)).toBe('/auth/login');
    });

    it('never redirects the public API to sign-in', () => {
      expect(routeAccess('/api/v1/submissions', null)).toBeNull();
    });
  });

  describe('/dev (form builder)', () => {
    it('requires sign-in', () => {
      expect(routeAccess('/dev/forms', null)).toBe('/auth/login');
    });

    it('allows admin and developer on the form list (Assign Access lives there)', () => {
      expect(routeAccess('/dev/forms', admin)).toBeNull();
      expect(routeAccess('/dev/forms/', dev)).toBeNull();
    });

    it('lets staff open the edit page, but only developers create forms', () => {
      expect(routeAccess('/dev/forms/new', dev)).toBeNull();
      expect(routeAccess('/dev/forms/abc/edit', dev)).toBeNull();
      expect(routeAccess('/dev/forms/new', admin)).toBe('/admin/users');
      expect(routeAccess('/dev/forms/abc/edit', admin)).toBeNull();
      expect(routeAccess('/dev/forms/abc/edit/', admin)).toBeNull();
      expect(routeAccess('/dev/forms/abc/edit', client)).toBe('/forms');
    });

    it('sends clients to their own home page', () => {
      expect(routeAccess('/dev/forms', client)).toBe('/forms');
    });
  });

  describe('/account (My account)', () => {
    it('requires sign-in', () => {
      expect(routeAccess('/account', null)).toBe('/auth/login');
    });

    it('is open to every signed-in role', () => {
      for (const user of [client, admin, dev]) {
        expect(routeAccess('/account', user)).toBeNull();
        expect(routeAccess('/account/', user)).toBeNull();
      }
    });

    it('sends anyone who must finish the account step there first', () => {
      expect(routeAccess('/account', newClient)).toBe('/auth/signup');
      expect(routeAccess('/account', { ...admin, mustChangePassword: true })).toBe('/auth/signup');
    });

    it('does not match a path that only shares the prefix', () => {
      expect(routeAccess('/accounts', null)).toBeNull();
    });
  });

  it('does not guard API routes (they return 401/403 themselves)', () => {
    expect(routeAccess('/api/forms', null)).toBeNull();
  });
});
