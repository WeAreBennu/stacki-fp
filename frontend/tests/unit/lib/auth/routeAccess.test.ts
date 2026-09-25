import { describe, it, expect } from 'vitest';
import { routeAccess, homeFor } from '@/lib/auth/routeAccess';

const client = { role: 'client' as const, profileComplete: true };
const newClient = { role: 'client' as const, profileComplete: false };
const admin = { role: 'admin' as const, profileComplete: true };
const dev = { role: 'developer' as const, profileComplete: true };

describe('homeFor', () => {
  it('sends clients to /forms, or to the account page until it is complete', () => {
    expect(homeFor(client)).toBe('/forms');
    expect(homeFor(newClient)).toBe('/auth/signup');
  });

  it('sends staff to user management', () => {
    expect(homeFor(admin)).toBe('/admin/users');
    expect(homeFor(dev)).toBe('/admin/users');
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

    it('keeps settings for admins only', () => {
      expect(routeAccess('/admin/settings', admin)).toBeNull();
      expect(routeAccess('/admin/settings', dev)).toBe('/admin/users');
      expect(routeAccess('/admin/settings', null)).toBe('/auth/login');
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

    it('allows only developers to create or edit forms, matching the APIs', () => {
      expect(routeAccess('/dev/forms/new', dev)).toBeNull();
      expect(routeAccess('/dev/forms/abc/edit', dev)).toBeNull();
      expect(routeAccess('/dev/forms/new', admin)).toBe('/admin/users');
      expect(routeAccess('/dev/forms/abc/edit', admin)).toBe('/admin/users');
    });

    it('sends clients to their own home page', () => {
      expect(routeAccess('/dev/forms', client)).toBe('/forms');
    });
  });

  it('does not guard API routes (they return 401/403 themselves)', () => {
    expect(routeAccess('/api/forms', null)).toBeNull();
  });
});
