import { describe, it, expect } from 'vitest';
import { canViewSubmission } from '@/lib/confidential/access';

const user = (role: string, usPerson: boolean, id = 'staff') => ({ id, email: 'x', role, profileComplete: true, usPerson }) as any;
const controlled = { user_id: 'client-1', itar_controlled: true };
const open = { user_id: 'client-1', itar_controlled: false };

describe('canViewSubmission', () => {
  it('lets anyone who can reach an uncontrolled submission see it', () => {
    expect(canViewSubmission(user('admin', false), open)).toBe(true);
  });

  it('lets verified US person staff see a controlled submission', () => {
    expect(canViewSubmission(user('admin', true), controlled)).toBe(true);
    expect(canViewSubmission(user('developer', true), controlled)).toBe(true);
  });

  it('hides a controlled submission from unverified staff', () => {
    expect(canViewSubmission(user('admin', false), controlled)).toBe(false);
  });

  it('always lets the submitter see their own submission', () => {
    expect(canViewSubmission(user('client', false, 'client-1'), controlled)).toBe(true);
  });

  it('never lets another client see it, even a verified one', () => {
    expect(canViewSubmission(user('client', true, 'client-2'), controlled)).toBe(false);
  });

  it('denies a signed-out caller', () => {
    expect(canViewSubmission(null, controlled)).toBe(false);
  });
});
