import { describe, expect, it } from 'vitest';
import { companyIdSchema, createCompanySchema, updateCompanySchema } from '@/lib/companies/validation';

const messages = (result: { success: boolean; error?: { issues: { message: string }[] } }) =>
  result.error?.issues.map((issue) => issue.message) ?? [];

describe('createCompanySchema', () => {
  it('trims the name and keeps only the fields given, blank ones as null', () => {
    const parsed = createCompanySchema.parse({ name: '  Acme Inc ', billing_city: ' Austin ', notes: '  ' });
    expect(parsed).toEqual({ name: 'Acme Inc', billing_city: 'Austin', notes: null });
  });

  it('requires a name', () => {
    expect(messages(createCompanySchema.safeParse({ name: '   ' }))).toEqual(['Company name is required']);
    expect(createCompanySchema.safeParse({}).success).toBe(false);
  });

  it('applies the column limits', () => {
    expect(createCompanySchema.safeParse({ name: 'a'.repeat(200) }).success).toBe(true);
    expect(messages(createCompanySchema.safeParse({ name: 'a'.repeat(201) }))).toEqual([
      'Company name must be 200 characters or fewer',
    ]);
    expect(messages(createCompanySchema.safeParse({ name: 'A', shipping_postal_code: '1'.repeat(21) }))).toEqual([
      'Shipping address: postal code must be 20 characters or fewer',
    ]);
  });

  it('checks the contact email but allows clearing it', () => {
    expect(messages(createCompanySchema.safeParse({ name: 'A', contact_email: 'not an email' }))).toEqual([
      'Enter an email address like name@example.com',
    ]);
    expect(createCompanySchema.parse({ name: 'A', contact_email: ' buyer@acme.example ' }).contact_email).toBe('buyer@acme.example');
    expect(createCompanySchema.parse({ name: 'A', contact_email: '' }).contact_email).toBeNull();
    expect(createCompanySchema.parse({ name: 'A', contact_email: null }).contact_email).toBeNull();
  });

  it('refuses unknown fields such as the slug or id', () => {
    expect(createCompanySchema.safeParse({ name: 'A', slug: 'a' }).success).toBe(false);
  });
});

describe('updateCompanySchema', () => {
  it('keeps only the fields given', () => {
    expect(updateCompanySchema.parse({ main_phone: ' 555 ', is_active: false })).toEqual({ main_phone: '555', is_active: false });
  });

  it('takes a main contact as a user id, or null to clear it (#199)', () => {
    const id = '3f1f8e8e-1a2b-4c3d-9e8f-0a1b2c3d4e5f';
    expect(updateCompanySchema.parse({ main_contact_id: id })).toEqual({ main_contact_id: id });
    expect(updateCompanySchema.parse({ main_contact_id: null })).toEqual({ main_contact_id: null });
    expect(messages(updateCompanySchema.safeParse({ main_contact_id: 'u1' }))).toEqual(['Choose one of the company users']);
  });

  it('refuses an empty update and a blank name', () => {
    expect(messages(updateCompanySchema.safeParse({}))).toEqual(['At least one field must be provided for update']);
    expect(updateCompanySchema.safeParse({ name: ' ' }).success).toBe(false);
  });
});

describe('companyIdSchema', () => {
  it('accepts only uuids', () => {
    expect(companyIdSchema.safeParse('3f1f8e8e-1a2b-4c3d-9e8f-0a1b2c3d4e5f').success).toBe(true);
    expect(messages(companyIdSchema.safeParse('acme'))).toEqual(['Invalid company ID format']);
  });
});
