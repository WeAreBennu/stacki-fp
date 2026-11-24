// Zod schemas for a company, mirroring the companies table: every text is
// trimmed, a blank optional one is stored as NULL, and the limits and the
// email pattern are the CHECK constraints' (./limits.ts).

import { z } from 'zod';
import { COMPANY_FIELD_LABELS } from './labels';
import { COMPANY_TEXT_LIMITS, EMAIL_PATTERN, type CompanyTextColumn } from './limits';

type OptionalColumn = Exclude<CompanyTextColumn, 'name'>;

const tooLong = (column: CompanyTextColumn) =>
  `${COMPANY_FIELD_LABELS[column]} must be ${COMPANY_TEXT_LIMITS[column]} characters or fewer`;

const nameSchema = z.string().trim().min(1, 'Company name is required').max(COMPANY_TEXT_LIMITS.name, tooLong('name'));

// undefined: left out (keep the stored value); null: cleared.
function optionalText(column: OptionalColumn) {
  return z
    .string()
    .trim()
    .max(COMPANY_TEXT_LIMITS[column], tooLong(column))
    .nullable()
    .optional()
    .transform((value) => (value === undefined ? undefined : value || null));
}

const emailSchema = optionalText('contact_email').refine((value) => !value || EMAIL_PATTERN.test(value), {
  message: 'Enter an email address like name@example.com',
});

const OPTIONAL_COLUMNS = (Object.keys(COMPANY_TEXT_LIMITS) as CompanyTextColumn[]).filter(
  (column): column is OptionalColumn => column !== 'name',
);

const detailShape = Object.fromEntries(
  OPTIONAL_COLUMNS.map((column) => [column, column === 'contact_email' ? emailSchema : optionalText(column)]),
) as Record<OptionalColumn, ReturnType<typeof optionalText>>;

// A field left out stays out (the stored value is kept); null clears it.
export type CompanyDetailsInput = Partial<Record<OptionalColumn, string | null>>;
export type CreateCompanyInput = { name: string } & CompanyDetailsInput;
export type UpdateCompanyInput = { name?: string; is_active?: boolean; main_contact_id?: string | null } & CompanyDetailsInput;

const withoutUndefined = <T>(data: object) =>
  Object.fromEntries(Object.entries(data).filter(([, value]) => value !== undefined)) as T;

export const createCompanySchema = z
  .object({ name: nameSchema, ...detailShape })
  .strict()
  .transform((data) => withoutUndefined<CreateCompanyInput>(data));

export const updateCompanySchema = z
  .object({
    name: nameSchema.optional(),
    ...detailShape,
    is_active: z.boolean().optional(),
    // One of the company's users (#199); null clears it.
    main_contact_id: z.string().uuid('Choose one of the company users').nullable().optional(),
  })
  .strict()
  .transform((data) => withoutUndefined<UpdateCompanyInput>(data))
  .refine((data) => Object.keys(data).length > 0, { message: 'At least one field must be provided for update' });

export const companyIdSchema = z.string().uuid('Invalid company ID format');
