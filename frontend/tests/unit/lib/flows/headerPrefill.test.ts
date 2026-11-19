import { describe, expect, it } from 'vitest';
import { emptyAnswers } from '@/lib/flows/answers';
import { HEADER_FIELD_IDS, headerValues, prefillHeader } from '@/lib/flows/headerPrefill';
import { ACME } from '../companies/fakeStore';

const company = { ...ACME, main_phone: '+1 512 555 0100' };
const modules = (fieldIds: string[]) => ({
  'shared-start': {
    slug: 'shared-start', name: 'Start', revision: 2,
    steps: [{ id: 'contacts', title: 'Contacts', fields: fieldIds.map((id) => ({ id, type: 'text', label: id })) }],
  },
}) as never;

describe('headerValues', () => {
  it('takes the company name, main address and main phone', () => {
    expect(headerValues({ company })).toEqual({ company_name: 'Acme Inc', company_address: 'Austin', company_phone: '+1 512 555 0100' });
  });

  it('leaves out what the company does not have, and everything without a company', () => {
    expect(headerValues({ company: { ...ACME, billing_city: null } })).toEqual({ company_name: 'Acme Inc' });
    expect(headerValues({ company: null })).toEqual({});
  });
});

describe('prefillHeader', () => {
  it('fills the Contacts step of the start section', () => {
    const answers = prefillHeader(emptyAnswers(), { company }, modules([...HEADER_FIELD_IDS, 'add_secondary']));
    expect(answers.start).toEqual({ contacts: { company_name: 'Acme Inc', company_address: 'Austin', company_phone: '+1 512 555 0100' } });
  });

  it('fills only the header fields the pinned module has', () => {
    expect(prefillHeader(emptyAnswers(), { company }, modules(['company_name'])).start).toEqual({ contacts: { company_name: 'Acme Inc' } });
  });

  it('keeps the answers as they were when there is nothing to fill', () => {
    const answers = emptyAnswers();
    expect(prefillHeader(answers, { company: null }, modules([...HEADER_FIELD_IDS]))).toBe(answers);
    expect(prefillHeader(answers, { company }, {})).toBe(answers);
    expect(prefillHeader(answers, { company }, modules(['add_secondary']))).toBe(answers);
  });
});
