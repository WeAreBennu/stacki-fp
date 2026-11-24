// Unit tests for user validation schemas
// Part of Issue #57 - Add Zod validation and security middleware

import { describe, it, expect } from 'vitest';
import {
  createUserSchemaFor,
  resetPasswordSchema,
  updateUserSchema,
  userIdSchema,
  checkPasswordStrength,
} from '@/lib/users/validation';

// email_link mode: clients get an invite email and no password (PR #186).
const createUserSchema = createUserSchemaFor('email_link');
const COMPANY = '3f1f8e8e-1a2b-4c3d-9e8f-0a1b2c3d4e5f';

describe('createUserSchema', () => {
  it('should validate valid user input', () => {
    const validInput = {
      email: 'test@example.com',
      role: 'client' as const,
      company_id: COMPANY,
    };

    const result = createUserSchema.safeParse(validInput);
    expect(result.success).toBe(true);
  });

  it('should validate user without company name', () => {
    const validInput = {
      email: 'test@example.com',
      password: 'SecurePass123!',
      role: 'admin' as const,
    };

    const result = createUserSchema.safeParse(validInput);
    expect(result.success).toBe(true);
  });

  it('should reject invalid email', () => {
    const invalidInput = {
      email: 'not-an-email',
      password: 'SecurePass123!',
      role: 'admin' as const,
    };

    const result = createUserSchema.safeParse(invalidInput);
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0].message).toContain('Invalid email');
    }
  });

  it('should reject empty email', () => {
    const invalidInput = {
      email: '',
      password: 'SecurePass123!',
      role: 'admin' as const,
    };

    const result = createUserSchema.safeParse(invalidInput);
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0].message).toContain('Email is required');
    }
  });

  it('should reject password shorter than 12 characters', () => {
    const invalidInput = {
      email: 'test@example.com',
      password: 'Short1!',
      role: 'admin' as const,
    };

    const result = createUserSchema.safeParse(invalidInput);
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0].message).toContain('at least 12 characters');
    }
  });

  it('should reject password without lowercase', () => {
    const invalidInput = {
      email: 'test@example.com',
      password: 'UPPERCASE123!',
      role: 'admin' as const,
    };

    const result = createUserSchema.safeParse(invalidInput);
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues.some(i => i.message.includes('lowercase'))).toBe(true);
    }
  });

  it('should reject password without uppercase', () => {
    const invalidInput = {
      email: 'test@example.com',
      password: 'lowercase123!',
      role: 'admin' as const,
    };

    const result = createUserSchema.safeParse(invalidInput);
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues.some(i => i.message.includes('uppercase'))).toBe(true);
    }
  });

  it('should reject password without number', () => {
    const invalidInput = {
      email: 'test@example.com',
      password: 'NoNumbersHere!',
      role: 'admin' as const,
    };

    const result = createUserSchema.safeParse(invalidInput);
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues.some(i => i.message.includes('number'))).toBe(true);
    }
  });

  it('should reject password without special character', () => {
    const invalidInput = {
      email: 'test@example.com',
      password: 'NoSpecialChar123',
      role: 'admin' as const,
    };

    const result = createUserSchema.safeParse(invalidInput);
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues.some(i => i.message.includes('special character'))).toBe(true);
    }
  });

  it('should reject invalid role', () => {
    const invalidInput = {
      email: 'test@example.com',
      password: 'SecurePass123!',
      role: 'superadmin',
    };

    const result = createUserSchema.safeParse(invalidInput);
    expect(result.success).toBe(false);
  });

  it('should accept all valid roles', () => {
    const roles = ['client', 'admin', 'developer'];

    roles.forEach(role => {
      const input = {
        email: 'test@example.com',
        ...(role === 'client' ? { company_id: COMPANY } : { password: 'SecurePass123!' }),
        role,
      };
      const result = createUserSchema.safeParse(input);
      expect(result.success).toBe(true);
    });
  });
});

describe('createUserSchema: passwords are staff-only', () => {
  const base = { email: 'test@example.com', password: 'SecurePass123!' };

  it.each(['admin', 'developer'] as const)('requires a password for %s', role => {
    const result = createUserSchema.safeParse({ email: base.email, role });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues).toEqual([
        expect.objectContaining({ path: ['password'], message: 'Password is required' }),
      ]);
    }
  });

  it.each(['admin', 'developer'] as const)('accepts a strong password for %s', role => {
    expect(createUserSchema.safeParse({ ...base, role }).success).toBe(true);
  });

  it('rejects a password for a client, even a strong one', () => {
    const result = createUserSchema.safeParse({ ...base, role: 'client', company_id: COMPANY });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues).toEqual([
        expect.objectContaining({ path: ['password'], message: expect.stringContaining('email link') }),
      ]);
    }
  });

  it('rejects an empty-string password for a client', () => {
    expect(createUserSchema.safeParse({ email: base.email, password: '', role: 'client' }).success).toBe(false);
  });

  it('accepts a client with no password', () => {
    expect(createUserSchema.safeParse({ email: base.email, role: 'client', company_id: COMPANY }).success).toBe(true);
  });
});

describe('createUserSchema: company', () => {
  it('requires a company for a client, and treats an empty choice as none', () => {
    for (const company_id of [undefined, '', null]) {
      const result = createUserSchema.safeParse({ email: 'c@example.com', role: 'client', company_id });
      expect(result.error?.issues).toEqual([expect.objectContaining({ path: ['company_id'], message: "Choose the client's company" })]);
    }
  });

  it('lets staff have a company or none, and refuses anything but a company id', () => {
    const staff = { email: 'a@example.com', role: 'admin', password: 'SecurePass123!' };
    expect(createUserSchema.parse({ ...staff, company_id: '' }).company_id).toBeUndefined();
    expect(createUserSchema.parse({ ...staff, company_id: COMPANY }).company_id).toBe(COMPANY);
    expect(createUserSchema.safeParse({ ...staff, company_id: 'Acme' }).error?.issues[0].message).toBe('Choose a company from the list');
  });
});

describe('createUserSchemaFor(password): clients get a temporary password', () => {
  const schema = createUserSchemaFor('password');

  it('requires a password for a client', () => {
    const result = schema.safeParse({ email: 'c@example.com', role: 'client', company_id: COMPANY });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues).toEqual([expect.objectContaining({ path: ['password'], message: 'Password is required' })]);
    }
  });

  it('applies the staff strength rules to it', () => {
    const result = schema.safeParse({ email: 'c@example.com', role: 'client', password: 'short' });
    expect(result.success).toBe(false);
  });

  it('accepts a client with a strong temporary password', () => {
    expect(schema.safeParse({ email: 'c@example.com', role: 'client', password: 'SecurePass123!', company_id: COMPANY }).success).toBe(true);
  });
});

describe('resetPasswordSchema', () => {
  it('accepts a strong password only', () => {
    expect(resetPasswordSchema.safeParse({ password: 'SecurePass123!' }).success).toBe(true);
    expect(resetPasswordSchema.safeParse({ password: 'weak' }).success).toBe(false);
    expect(resetPasswordSchema.safeParse({ password: 'SecurePass123!', extra: 1 }).success).toBe(false);
  });
});

describe('updateUserSchema', () => {
  it('should validate email update', () => {
    const validInput = {
      email: 'newemail@example.com',
    };

    const result = updateUserSchema.safeParse(validInput);
    expect(result.success).toBe(true);
  });

  it('should validate role update', () => {
    const validInput = {
      role: 'admin' as const,
    };

    const result = updateUserSchema.safeParse(validInput);
    expect(result.success).toBe(true);
  });

  it('should validate company update', () => {
    const validInput = {
      company_id: COMPANY,
    };

    const result = updateUserSchema.safeParse(validInput);
    expect(result.success).toBe(true);
  });

  it('should validate is_active update', () => {
    const validInput = {
      is_active: false,
    };

    const result = updateUserSchema.safeParse(validInput);
    expect(result.success).toBe(true);
  });

  it('should validate multiple fields update', () => {
    const validInput = {
      email: 'newemail@example.com',
      role: 'admin' as const,
      company_id: COMPANY,
    };

    const result = updateUserSchema.safeParse(validInput);
    expect(result.success).toBe(true);
  });

  it('should reject empty update', () => {
    const invalidInput = {};

    const result = updateUserSchema.safeParse(invalidInput);
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0].message).toContain('At least one field');
    }
  });

  it('should reject invalid email in update', () => {
    const invalidInput = {
      email: 'not-an-email',
    };

    const result = updateUserSchema.safeParse(invalidInput);
    expect(result.success).toBe(false);
  });
});

describe('userIdSchema', () => {
  it('should validate valid UUID', () => {
    const validInput = {
      id: '123e4567-e89b-12d3-a456-426614174000',
    };

    const result = userIdSchema.safeParse(validInput);
    expect(result.success).toBe(true);
  });

  it('should reject invalid UUID', () => {
    const invalidInput = {
      id: 'not-a-uuid',
    };

    const result = userIdSchema.safeParse(invalidInput);
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0].message).toContain('Invalid user ID');
    }
  });

  it('should reject empty string', () => {
    const invalidInput = {
      id: '',
    };

    const result = userIdSchema.safeParse(invalidInput);
    expect(result.success).toBe(false);
  });
});

describe('checkPasswordStrength', () => {
  it('should give high score for strong password', () => {
    const result = checkPasswordStrength('VerySecurePass123!@#');
    expect(result.score).toBeGreaterThanOrEqual(5);
    expect(result.feedback).toHaveLength(0);
  });

  it('should give low score for weak password', () => {
    const result = checkPasswordStrength('weak');
    expect(result.score).toBeLessThan(3);
    expect(result.feedback.length).toBeGreaterThan(0);
  });

  it('should provide feedback for missing lowercase', () => {
    const result = checkPasswordStrength('UPPERCASE123!');
    expect(result.feedback).toContain('Add lowercase letters');
  });

  it('should provide feedback for missing uppercase', () => {
    const result = checkPasswordStrength('lowercase123!');
    expect(result.feedback).toContain('Add uppercase letters');
  });

  it('should provide feedback for missing numbers', () => {
    const result = checkPasswordStrength('NoNumbersHere!');
    expect(result.feedback).toContain('Add numbers');
  });

  it('should provide feedback for missing special characters', () => {
    const result = checkPasswordStrength('NoSpecialChar123');
    expect(result.feedback).toContain('Add special characters');
  });

  it('should provide feedback for short password', () => {
    const result = checkPasswordStrength('Short1!');
    expect(result.feedback).toContain('Use at least 12 characters');
  });

  it('should give bonus score for long password', () => {
    const short = checkPasswordStrength('SecurePass1!');
    const long = checkPasswordStrength('VeryLongSecurePass1!');
    expect(long.score).toBeGreaterThan(short.score);
  });
});
