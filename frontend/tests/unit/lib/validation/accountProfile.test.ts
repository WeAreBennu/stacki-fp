import { describe, it, expect } from 'vitest';
import { accountProfileSchema } from '@/lib/validation/accountProfile';

const valid = { first_name: 'Ada', last_name: 'Lovelace', job_title: 'Engineer' };

describe('accountProfileSchema', () => {
  it('accepts a complete profile and trims values', () => {
    const result = accountProfileSchema.parse({ ...valid, first_name: '  Ada  ' });
    expect(result).toEqual(valid);
  });

  it('makes job title optional and stores a blank one as null', () => {
    expect(accountProfileSchema.parse({ ...valid, job_title: undefined }).job_title).toBeNull();
    expect(accountProfileSchema.parse({ ...valid, job_title: '   ' }).job_title).toBeNull();
    expect(accountProfileSchema.parse({ ...valid, job_title: null }).job_title).toBeNull();
  });

  it.each(['first_name', 'last_name'] as const)('requires %s', (key) => {
    const result = accountProfileSchema.safeParse({ ...valid, [key]: '  ' });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0].path).toEqual([key]);
  });

  it('rejects values over the length limits', () => {
    expect(accountProfileSchema.safeParse({ ...valid, first_name: 'a'.repeat(101) }).success).toBe(false);
    expect(accountProfileSchema.safeParse({ ...valid, job_title: 'a'.repeat(101) }).success).toBe(false);
  });

  it('rejects fields outside the account form, such as role, email or company', () => {
    expect(accountProfileSchema.safeParse({ ...valid, company_name: 'Acme' }).success).toBe(false);
    expect(accountProfileSchema.safeParse({ ...valid, company_id: '3f1f8e8e-1a2b-4c3d-9e8f-0a1b2c3d4e5f' }).success).toBe(false);
    expect(accountProfileSchema.safeParse({ ...valid, role: 'admin' }).success).toBe(false);
    expect(accountProfileSchema.safeParse({ ...valid, email: 'x@example.com' }).success).toBe(false);
  });
});
