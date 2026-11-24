// The company form as the Companies page sees it (#198): which inputs it
// shows, grouped, and what it sends: every field checked with the same
// schema the API uses, and on edit only the fields that changed.

import { issueErrors, type FieldErrors } from '@/lib/users/accountForm';
import { companyChanges } from './editCompany';
import { ADDRESS_KIND_LABELS, ADDRESS_PART_LABELS, COMPANY_FIELD_LABELS } from './labels';
import { ADDRESS_PARTS, COMPANY_TEXT_LIMITS, addressColumn, type AddressKind, type CompanyTextColumn } from './limits';
import type { Company } from './types';
import { createCompanySchema, type CreateCompanyInput, type UpdateCompanyInput } from './validation';

export interface CompanyFieldSpec {
  name: CompanyTextColumn;
  label: string;
  type?: 'email' | 'tel';
  multiline?: boolean;
}

export interface CompanyFieldGroup {
  legend: string;
  fields: CompanyFieldSpec[];
}

export type CompanyFormValues = Record<CompanyTextColumn, string>;

const addressGroup = (kind: AddressKind): CompanyFieldGroup => ({
  legend: ADDRESS_KIND_LABELS[kind],
  fields: ADDRESS_PARTS.map((part) => ({ name: addressColumn(kind, part), label: ADDRESS_PART_LABELS[part] })),
});

export const COMPANY_FORM_GROUPS: CompanyFieldGroup[] = [
  {
    legend: 'Company',
    fields: [
      { name: 'name', label: COMPANY_FIELD_LABELS.name },
      { name: 'main_phone', label: COMPANY_FIELD_LABELS.main_phone, type: 'tel' },
      { name: 'contact_email', label: COMPANY_FIELD_LABELS.contact_email, type: 'email' },
    ],
  },
  addressGroup('billing'),
  addressGroup('shipping'),
  { legend: 'Notes', fields: [{ name: 'notes', label: COMPANY_FIELD_LABELS.notes, multiline: true }] },
];

const COLUMNS = Object.keys(COMPANY_TEXT_LIMITS) as CompanyTextColumn[];

export function companyFormValues(company: Company | null): CompanyFormValues {
  return Object.fromEntries(COLUMNS.map((column) => [column, company?.[column] ?? ''])) as CompanyFormValues;
}

type Checked<T> = { ok: true; data: T } | { ok: false; errors: FieldErrors };

export function companyFormInput(values: CompanyFormValues): Checked<CreateCompanyInput> {
  const parsed = createCompanySchema.safeParse(values);
  return parsed.success ? { ok: true, data: parsed.data } : { ok: false, errors: issueErrors(parsed.error.issues) };
}

export function companyFormChanges(company: Company, values: CompanyFormValues): Checked<UpdateCompanyInput> {
  const checked = companyFormInput(values);
  if (!checked.ok) return checked;
  return { ok: true, data: companyChanges(company, checked.data).new as UpdateCompanyInput };
}
