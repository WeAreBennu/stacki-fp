import { describe, it, expect } from 'vitest';
import { newPasswordErrors } from '@/lib/validation/newPassword';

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
