// Zod validation schemas for user management
// Part of Issue #57 - Add Zod validation and security middleware

import { z } from 'zod';
import type { ClientSignInMode } from '@/lib/auth/clientSignInMode';
import { usesPassword } from '@/lib/auth/clientSignInMode';

// User role enum
export const userRoleSchema = z.enum(['client', 'admin', 'developer']);

// Email validation (RFC 5322 compliant)
const emailSchema = z
  .string()
  .min(1, 'Email is required')
  .email('Invalid email format')
  .max(255, 'Email must be less than 255 characters');

// Password validation (strong password requirements). Used for every
// password: staff, temporary client passwords, resets and chosen ones.
export const passwordSchema = z
  .string()
  .min(12, 'Password must be at least 12 characters')
  .max(128, 'Password must be less than 128 characters')
  .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
  .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
  .regex(/[0-9]/, 'Password must contain at least one number')
  .regex(/[^a-zA-Z0-9]/, 'Password must contain at least one special character');

// A user's company (#198), picked from the list: its id. Clients must have
// one; staff may. '' from a picker's empty choice means none.
export const COMPANY_REQUIRED_MESSAGE = "Choose the client's company";
const companyIdSchema = z.string().uuid('Choose a company from the list');
const noneToUndefined = (value: unknown) => (value === '' || value === null ? undefined : value);

// UUID validation
const uuidSchema = z
  .string()
  .uuid('Invalid user ID format');

// Create user input schema. Who gets a password depends on the client
// sign-in mode: staff always; clients only in `password` mode (a temporary
// one the admin shares). In `email_link` mode a client gets an invite email
// and must not have a password.
export function createUserSchemaFor(mode: ClientSignInMode) {
  return z
    .object({
      email: emailSchema,
      password: z.string().optional(),
      role: userRoleSchema,
      company_id: z.preprocess(noneToUndefined, companyIdSchema.optional()),
    })
    .superRefine((data, ctx) => {
      if (data.role === 'client' && !data.company_id) {
        ctx.addIssue({ code: 'custom', path: ['company_id'], message: COMPANY_REQUIRED_MESSAGE });
      }
      if (!usesPassword(data.role, mode)) {
        if (data.password !== undefined) {
          ctx.addIssue({
            code: 'custom',
            path: ['password'],
            message: 'Clients sign in with the email link and cannot have a password',
          });
        }
        return;
      }
      const result = passwordSchema.safeParse(data.password);
      if (result.success) return;
      for (const issue of result.error.issues) {
        ctx.addIssue({ code: 'custom', path: ['password'], message: data.password === undefined ? 'Password is required' : issue.message });
      }
    });
}

// An admin setting a new temporary password for someone.
export const resetPasswordSchema = z.object({ password: passwordSchema }).strict();

// An admin editing a user (PATCH /api/users/[id]). Every field is optional:
// one left out keeps its value. Text limits mirror the profiles CHECK
// constraints; a blank name, job title or company clears it (NULL). The email
// is trimmed and lowercased, as the sign-in (auth.users) stores it.
const optionalText = (label: string, max: number) =>
  z
    .string()
    .trim()
    .max(max, `${label} must be ${max} characters or fewer`)
    .nullable()
    .optional()
    .transform((value) => (value === undefined ? undefined : value || null));

const editEmailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(1, 'Email is required')
  .email('Invalid email format')
  .max(255, 'Email must be less than 255 characters');

export const updateUserSchema = z
  .object({
    email: editEmailSchema.optional(),
    role: userRoleSchema.optional(),
    first_name: optionalText('First name', 100),
    last_name: optionalText('Last name', 100),
    job_title: optionalText('Job title', 100),
    // null (or '' from the picker) clears it.
    company_id: z.preprocess((value) => (value === '' ? null : value), companyIdSchema.nullable().optional()),
    is_active: z.boolean().optional(),
  })
  .transform((data) => Object.fromEntries(Object.entries(data).filter(([, value]) => value !== undefined)) as typeof data)
  .refine((data) => Object.keys(data).length > 0, { message: 'At least one field must be provided for update' });

// User ID parameter schema
export const userIdSchema = z.object({
  id: uuidSchema,
});

// Password strength checker (returns strength level)
export function checkPasswordStrength(password: string): {
  score: number;
  feedback: string[];
} {
  const feedback: string[] = [];
  let score = 0;

  if (password.length >= 12) score += 1;
  if (password.length >= 16) score += 1;
  if (/[a-z]/.test(password)) score += 1;
  if (/[A-Z]/.test(password)) score += 1;
  if (/[0-9]/.test(password)) score += 1;
  if (/[^a-zA-Z0-9]/.test(password)) score += 1;

  if (password.length < 12) {
    feedback.push('Use at least 12 characters');
  }
  if (!/[a-z]/.test(password)) {
    feedback.push('Add lowercase letters');
  }
  if (!/[A-Z]/.test(password)) {
    feedback.push('Add uppercase letters');
  }
  if (!/[0-9]/.test(password)) {
    feedback.push('Add numbers');
  }
  if (!/[^a-zA-Z0-9]/.test(password)) {
    feedback.push('Add special characters');
  }

  return { score, feedback };
}

// Type exports
export type CreateUserInput = z.infer<ReturnType<typeof createUserSchemaFor>>;
export type UpdateUserInput = z.infer<typeof updateUserSchema>;
export type UserRole = z.infer<typeof userRoleSchema>;
