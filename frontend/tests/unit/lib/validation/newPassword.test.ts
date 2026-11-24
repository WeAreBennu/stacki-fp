import { describe, it, expect } from 'vitest';
import { changePasswordBodySchema, changePasswordErrors, newPasswordErrors, SAME_PASSWORD_MESSAGE } from '@/lib/validation/newPassword';

describe('newPasswordErrors', () => {
  it('passes a strong password typed twice', () => {
    expect(newPasswordErrors('Brand-New-Pass1', 'Brand-New-Pass1')).toEqual({});
  });

  it('names the first strength rule broken', () => {
    expect(newPasswordErrors('short', 'short')).toEqual({ new_password: 'Password must be at least 12 characters' });
  });

  it('asks for a matching confirmation', () => {
    expect(newPasswordErrors('Brand-New-Pass1', 'Brand-New-Pass2')).toEqual({ confirm_password: 'The passwords do not match' });
  });
});

describe('changePasswordErrors', () => {
  const values = (overrides = {}) => ({
    current_password: 'Old-Pass-Word1', new_password: 'Brand-New-Pass1', confirm_password: 'Brand-New-Pass1', ...overrides,
  });

  it('passes a filled current password and a strong, confirmed, different new one', () => {
    expect(changePasswordErrors(values())).toEqual({});
  });

  it('asks for the current password', () => {
    expect(changePasswordErrors(values({ current_password: '' }))).toEqual({ current_password: 'Enter your current password' });
  });

  it('checks the new password like the account step does', () => {
    expect(changePasswordErrors(values({ new_password: 'short', confirm_password: 'short' }))).toEqual({
      new_password: 'Password must be at least 12 characters',
    });
    expect(changePasswordErrors(values({ confirm_password: 'other' }))).toEqual({ confirm_password: 'The passwords do not match' });
  });

  it('refuses a new password equal to the current one', () => {
    const same = 'Brand-New-Pass1';
    expect(changePasswordErrors(values({ current_password: same }))).toEqual({ new_password: SAME_PASSWORD_MESSAGE });
    expect(SAME_PASSWORD_MESSAGE).toBe('Choose a password different from your current one');
  });
});

describe('changePasswordBodySchema', () => {
  it('takes exactly the three strings', () => {
    const body = { current_password: 'a', new_password: 'b', confirm_password: 'b' };
    expect(changePasswordBodySchema.parse(body)).toEqual(body);
    expect(changePasswordBodySchema.safeParse({ ...body, email: 'x@example.com' }).success).toBe(false);
    expect(changePasswordBodySchema.safeParse({ ...body, current_password: 1 }).success).toBe(false);
    expect(changePasswordBodySchema.safeParse({ ...body, current_password: 'x'.repeat(129) }).success).toBe(false);
  });
});
