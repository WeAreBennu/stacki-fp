// The person-level contact details a user keeps on their own account (#125):
// their phone and one secondary (proxy) contact. Company details live on the
// company (#198), not here. The limits and rules mirror the CHECK constraints
// in supabase/migrations/20261121120000_profile_contact_details.sql
// (tests/unit/migrations/profileContactMigration.test.ts keeps them equal).

import { z } from 'zod';
import { EMAIL_PATTERN } from '@/lib/companies/limits';

export const CONTACT_COLUMNS = ['phone', 'secondary_contact_name', 'secondary_contact_email', 'secondary_contact_phone'] as const;
export type ContactColumn = (typeof CONTACT_COLUMNS)[number];
export type AccountContact = Record<ContactColumn, string | null>;

export const CONTACT_LIMITS: Record<ContactColumn, number> = {
  phone: 50,
  secondary_contact_name: 200,
  secondary_contact_email: 255,
  secondary_contact_phone: 50,
};

export const EMPTY_CONTACT: AccountContact = {
  phone: null,
  secondary_contact_name: null,
  secondary_contact_email: null,
  secondary_contact_phone: null,
};

const optionalText = (column: ContactColumn) =>
  z
    .string()
    .trim()
    .max(CONTACT_LIMITS[column], `Must be ${CONTACT_LIMITS[column]} characters or fewer`)
    .nullish()
    .transform((value) => (value ? value : null));

const email = optionalText('secondary_contact_email').refine((value) => !value || EMAIL_PATTERN.test(value), {
  message: 'Enter an email address like name@example.com',
});

type Ctx = z.RefinementCtx;
const missing = (ctx: Ctx, column: ContactColumn, what: string) =>
  ctx.addIssue({ code: 'custom', path: [column], message: `Enter the secondary contact ${what}` });

// profiles_secondary_contact_pair and profiles_secondary_contact_phone_needs_name.
function checkSecondary(contact: AccountContact, ctx: Ctx): void {
  const { secondary_contact_name: name, secondary_contact_email: mail, secondary_contact_phone: phone } = contact;
  if (name && !mail) missing(ctx, 'secondary_contact_email', 'email');
  if (!name && (mail || phone)) missing(ctx, 'secondary_contact_name', 'name');
}

export const accountContactSchema = z
  .object({
    phone: optionalText('phone'),
    secondary_contact_name: optionalText('secondary_contact_name'),
    secondary_contact_email: email,
    secondary_contact_phone: optionalText('secondary_contact_phone'),
  })
  .strict()
  .superRefine(checkSecondary);

export type AccountContactInput = z.input<typeof accountContactSchema>;
