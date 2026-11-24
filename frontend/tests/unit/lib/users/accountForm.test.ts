import { describe, it, expect } from 'vitest';
import { ACCOUNT_FIELDS, accountValues, EMPTY_ACCOUNT_VALUES, issueErrors } from '@/lib/users/accountForm';

describe('ACCOUNT_FIELDS', () => {
  it('lists the editable account fields in page order, with job title the only optional one', () => {
    expect(ACCOUNT_FIELDS.map((field) => [field.name, field.required])).toEqual([
      ['first_name', true],
      ['last_name', true],
      ['company_name', true],
      ['job_title', false],
    ]);
  });

  it('gives every field a label and an autocomplete token', () => {
    for (const field of ACCOUNT_FIELDS) {
      expect(field.label).not.toBe('');
      expect(field.autoComplete).not.toBe('');
    }
  });
});

describe('accountValues', () => {
  it('turns a loaded account into input values, with missing or null fields blank', () => {
    expect(accountValues({ first_name: 'Ada', last_name: null, company_name: 'Acme' })).toEqual({
      first_name: 'Ada',
      last_name: '',
      company_name: 'Acme',
      job_title: '',
    });
  });

  it('ignores fields outside the account form', () => {
    expect(accountValues({ email: 'x@example.com', role: 'admin' } as never)).toEqual(EMPTY_ACCOUNT_VALUES);
  });
});

describe('issueErrors', () => {
  it('maps each validation issue to its field', () => {
    expect(issueErrors([{ path: ['first_name'], message: 'First name is required' }])).toEqual({
      first_name: 'First name is required',
    });
  });
});
