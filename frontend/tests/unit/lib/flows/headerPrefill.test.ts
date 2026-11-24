import { describe, expect, it } from 'vitest';
import { emptyAnswers } from '@/lib/flows/answers';
import { HEADER_FIELD_IDS, headerGroups, prefillHeader, type HeaderSource } from '@/lib/flows/headerPrefill';
import { ACME } from '../companies/fakeStore';

const company = { ...ACME, main_phone: '+1 512 555 0100' };
const grace = { id: 'u2', email: 'grace@acme.example', first_name: 'Grace', last_name: 'Hopper', is_active: true };
const source = (overrides: Partial<HeaderSource> = {}): HeaderSource => ({ company, mainContact: null, drafterId: 'u1', ...overrides });
const CONTACT_IDS = ['add_secondary', 'secondary_contacts'];
const modules = (fieldIds: string[]) => ({
  'shared-start': {
    slug: 'shared-start', name: 'Start', revision: 2,
    steps: [{ id: 'contacts', title: 'Contacts', fields: fieldIds.map((id) => ({ id, type: 'text', label: id })) }],
  },
}) as never;
const contact = (name: string, email: string) => ({ add_secondary: 'yes', secondary_contacts: [{ contact_name: name, contact_email: email }] });

describe('headerGroups', () => {
  it('takes the company name, main address and main phone', () => {
    expect(headerGroups(source())).toEqual([{ company_name: 'Acme Inc' }, { company_address: 'Austin' }, { company_phone: '+1 512 555 0100' }]);
  });

  it('leaves out what the company does not have, and everything without a company', () => {
    expect(headerGroups(source({ company: { ...ACME, billing_city: null } }))).toEqual([{ company_name: 'Acme Inc' }]);
    expect(headerGroups(source({ company: null }))).toEqual([]);
  });

  it('adds the main contact as a secondary contact, named or by email (#199)', () => {
    expect(headerGroups(source({ company: null, mainContact: grace }))).toEqual([contact('Grace Hopper', grace.email)]);
    const unnamed = { ...grace, first_name: null, last_name: null };
    expect(headerGroups(source({ company: null, mainContact: unnamed }))).toEqual([contact(grace.email, grace.email)]);
  });

  it('leaves out a main contact who is drafting or deactivated', () => {
    expect(headerGroups(source({ company: null, mainContact: grace, drafterId: 'u2' }))).toEqual([]);
    expect(headerGroups(source({ company: null, mainContact: { ...grace, is_active: false } }))).toEqual([]);
  });
});

describe('prefillHeader', () => {
  it('fills the Contacts step of the start section', () => {
    const answers = prefillHeader(emptyAnswers(), source({ mainContact: grace }), modules([...HEADER_FIELD_IDS, ...CONTACT_IDS]));
    expect(answers.start).toEqual({
      contacts: { company_name: 'Acme Inc', company_address: 'Austin', company_phone: '+1 512 555 0100', ...contact('Grace Hopper', grace.email) },
    });
  });

  it('fills only the header fields the pinned module has, a contact only with both its fields', () => {
    expect(prefillHeader(emptyAnswers(), source({ mainContact: grace }), modules(['company_name', 'add_secondary'])).start).toEqual({
      contacts: { company_name: 'Acme Inc' },
    });
  });

  it('keeps the answers as they were when there is nothing to fill', () => {
    const answers = emptyAnswers();
    expect(prefillHeader(answers, source({ company: null }), modules([...HEADER_FIELD_IDS]))).toBe(answers);
    expect(prefillHeader(answers, source(), {})).toBe(answers);
    expect(prefillHeader(answers, source(), modules(['add_secondary']))).toBe(answers);
  });
});
