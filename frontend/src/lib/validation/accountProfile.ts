// Fields a user may set on their own account page. Strict: role, email and
// activation are admin-managed and must never be writable from this form.
// Limits mirror the profiles column CHECK constraints.

import { z } from 'zod';

const required = (label: string, max: number) =>
  z.string().trim().min(1, `${label} is required`).max(max, `${label} must be ${max} characters or fewer`);

export const accountProfileSchema = z
  .object({
    first_name: required('First name', 100),
    last_name: required('Last name', 100),
    company_name: required('Company', 200),
    job_title: z
      .string()
      .trim()
      .max(100, 'Job title must be 100 characters or fewer')
      .nullish()
      .transform((value) => (value ? value : null)),
  })
  .strict();

export type AccountProfileInput = z.input<typeof accountProfileSchema>;
export type AccountProfile = z.output<typeof accountProfileSchema>;
