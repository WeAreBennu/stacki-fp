// The editable account fields as a form sees them: which inputs to show, in
// which order, and how a loaded account or a validation failure maps onto
// them. Shared by the first-time account step and My account.

export type AccountField = 'first_name' | 'last_name' | 'company_name' | 'job_title';
export type AccountValues = Record<AccountField, string>;
export type FieldErrors = Partial<Record<string, string>>;

export interface AccountFieldSpec {
  name: AccountField;
  label: string;
  required: boolean;
  autoComplete: string;
}

export const ACCOUNT_FIELDS: readonly AccountFieldSpec[] = [
  { name: 'first_name', label: 'First name', required: true, autoComplete: 'given-name' },
  { name: 'last_name', label: 'Last name', required: true, autoComplete: 'family-name' },
  { name: 'company_name', label: 'Company', required: true, autoComplete: 'organization' },
  { name: 'job_title', label: 'Job title', required: false, autoComplete: 'organization-title' },
];

export const EMPTY_ACCOUNT_VALUES: AccountValues = { first_name: '', last_name: '', company_name: '', job_title: '' };

export function accountValues(data: Partial<Record<AccountField, string | null>>): AccountValues {
  return Object.fromEntries(ACCOUNT_FIELDS.map(({ name }) => [name, data[name] ?? ''])) as AccountValues;
}

export function issueErrors(issues: readonly { path: readonly PropertyKey[]; message: string }[]): FieldErrors {
  return Object.fromEntries(issues.map((issue) => [issue.path[0], issue.message]));
}
