import { describe, expect, it } from 'vitest';
import { parseBootstrapArgs, planBootstrap } from '../../../../scripts/lib/bootstrapAdmin';

const PASSWORD = 'correct-horse-battery';

describe('parseBootstrapArgs', () => {
  it('reads email and password from flags', () => {
    expect(parseBootstrapArgs(['--email', 'Boss@QP.com', '--password', PASSWORD], {})).toEqual({
      email: 'boss@qp.com', password: PASSWORD, promoteExisting: false,
    });
  });
  it('reads both from the environment', () => {
    expect(parseBootstrapArgs([], { BOOTSTRAP_ADMIN_EMAIL: 'a@b.co', BOOTSTRAP_ADMIN_PASSWORD: PASSWORD }))
      .toMatchObject({ email: 'a@b.co', password: PASSWORD });
  });
  it('requires a valid email', () => {
    expect(() => parseBootstrapArgs([], { BOOTSTRAP_ADMIN_PASSWORD: PASSWORD })).toThrow(/--email/);
    expect(() => parseBootstrapArgs(['--email', 'nope'], { BOOTSTRAP_ADMIN_PASSWORD: PASSWORD })).toThrow(/--email/);
  });
  it('requires a long enough password unless promoting', () => {
    expect(() => parseBootstrapArgs(['--email', 'a@b.co'], {})).toThrow(/BOOTSTRAP_ADMIN_PASSWORD/);
    expect(() => parseBootstrapArgs(['--email', 'a@b.co'], { BOOTSTRAP_ADMIN_PASSWORD: 'short' })).toThrow(/at least 12/);
    expect(parseBootstrapArgs(['--email', 'a@b.co', '--promote-existing'], {})).toEqual({
      email: 'a@b.co', password: undefined, promoteExisting: true,
    });
  });
  it('never puts the password in an error message', () => {
    expect.assertions(1);
    try {
      parseBootstrapArgs(['--email', 'bad', '--password', 'secret-short'], {});
    } catch (error) {
      expect((error as Error).message).not.toContain('secret-short');
    }
  });
});

describe('planBootstrap', () => {
  const none = { authUserId: null, profileId: null };
  it('creates both when nothing exists', () => {
    expect(planBootstrap({ ...none, promoteExisting: false })).toBe('create-user-and-profile');
    expect(planBootstrap({ ...none, promoteExisting: true })).toBe('create-user-and-profile');
  });
  it('refuses an existing profile unless promoting', () => {
    const existing = { authUserId: 'u', profileId: 'u' };
    expect(planBootstrap({ ...existing, promoteExisting: false })).toBe('refuse-profile-exists');
    expect(planBootstrap({ ...existing, promoteExisting: true })).toBe('promote-profile');
  });
  it('refuses a profile-less auth user unless promoting', () => {
    const existing = { authUserId: 'u', profileId: null };
    expect(planBootstrap({ ...existing, promoteExisting: false })).toBe('refuse-user-exists');
    expect(planBootstrap({ ...existing, promoteExisting: true })).toBe('create-profile-for-existing-user');
  });
});
