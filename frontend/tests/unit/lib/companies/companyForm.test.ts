import { describe, expect, it } from 'vitest';
import { COMPANY_FORM_GROUPS, companyFormChanges, companyFormInput, companyFormValues } from '@/lib/companies/companyForm';
import { COMPANY_TEXT_LIMITS } from '@/lib/companies/limits';
import { ACME } from './fakeStore';

describe('COMPANY_FORM_GROUPS', () => {
  it('shows every company text column once, in labelled groups', () => {
    const names = COMPANY_FORM_GROUPS.flatMap((group) => group.fields.map((field) => field.name));
    expect(names.sort()).toEqual(Object.keys(COMPANY_TEXT_LIMITS).sort());
    expect(COMPANY_FORM_GROUPS.map((group) => group.legend)).toEqual(['Company', 'Billing address', 'Shipping address', 'Notes']);
    expect(COMPANY_FORM_GROUPS[1].fields[0]).toEqual({ name: 'billing_line1', label: 'Address line 1' });
  });
});

describe('companyFormValues', () => {
  it('starts empty for a new company and from the saved values otherwise', () => {
    expect(companyFormValues(null).name).toBe('');
    expect(companyFormValues(ACME)).toMatchObject({ name: 'Acme Inc', billing_city: 'Austin', notes: '' });
  });
});

describe('companyFormInput', () => {
  it('sends every field, blank ones as null', () => {
    const result = companyFormInput({ ...companyFormValues(null), name: ' Acme ', main_phone: '555' });
    expect(result.ok && result.data).toMatchObject({ name: 'Acme', main_phone: '555', notes: null });
  });

  it('returns field errors keyed by field', () => {
    expect(companyFormInput({ ...companyFormValues(null), contact_email: 'nope' })).toEqual({
      ok: false,
      errors: { name: 'Company name is required', contact_email: 'Enter an email address like name@example.com' },
    });
  });
});

describe('companyFormChanges', () => {
  it('sends only what changed', () => {
    const values = { ...companyFormValues(ACME), billing_city: '', notes: 'Net 30' };
    expect(companyFormChanges(ACME, values)).toEqual({ ok: true, data: { billing_city: null, notes: 'Net 30' } });
  });

  it('returns field errors instead', () => {
    expect(companyFormChanges(ACME, { ...companyFormValues(ACME), name: '' })).toMatchObject({ ok: false });
  });
});
