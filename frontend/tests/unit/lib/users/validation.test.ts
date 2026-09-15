// Unit tests for user validation schemas
// Part of Issue #57 - Add Zod validation and security middleware

import { describe, it, expect } from 'vitest';
import {
  createUserSchema,
  updateUserSchema,
  userIdSchema,
  checkPasswordStrength,
} from '@/lib/users/validation';

describe('createUserSchema', () => {
  it('should validate valid user input', () => {
    const validInput = {
      email: 'test@example.com',
      password: 'SecurePass123!',
      role: 'client' as const,
      company_name: 'Acme Corp',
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
      role: 'client' as const,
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
      role: 'client' as const,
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
      role: 'client' as const,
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
      role: 'client' as const,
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
      role: 'client' as const,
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
      role: 'client' as const,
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
      role: 'client' as const,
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
        password: 'SecurePass123!',
        role,
      };
      const result = createUserSchema.safeParse(input);
      expect(result.success).toBe(true);
    });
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

  it('should validate company name update', () => {
    const validInput = {
      company_name: 'New Company',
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
      company_name: 'New Company',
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
