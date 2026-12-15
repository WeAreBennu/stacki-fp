import { describe, expect, it } from 'vitest';
import { emptyAnswers } from '@/lib/flows/answers';
import {
  HEADER_FIELD_IDS,
  OWN_EMAIL_FIELD_ID,
  OWN_FIELD_IDS,
  OWN_NAME_FIELD_ID,
  OWN_PHONE_FIELD_ID,
  headerGroups,
  prefillHeader,
  type HeaderSource,
} from '@/lib/flows/headerPrefill';
import { EMPTY_CONTACT } from '@/lib/validation/accountContact';
import { ACME } from '../companies/fakeStore';

const company = { ...ACME, main_phone: '+1 512 555 0100' };
const grace = { id: 'u2', email: 'grace@acme.example', first_name: 'Grace', last_name: 'Hopper', is_active: true };
const source = (overrides: Partial<HeaderSource> = {}): HeaderSource => ({ company, mainContact: null, drafterId: 'u1', own: null, ...overrides });
const proxy = { ...EMPTY_CONTACT, secondary_contact_name: 'Alan Turing', secondary_contact_email: 'alan@acme.example' };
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

  it('takes the contact email of the company', () => {
    expect(headerGroups(source({ company: { ...ACME, billing_city: null, contact_email: 'orders@acme.example' } }))).toEqual([
      { company_name: 'Acme Inc' }, { company_email: 'orders@acme.example' },
    ]);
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

describe('headerGroups, person-level fields from the account (#125, #222)', () => {
  it('takes the own name, email and phone of the user', () => {
    const drafter = { email: 'ada@acme.example', first_name: 'Ada', last_name: 'Lovelace' };
    const own = { ...EMPTY_CONTACT, phone: '+1 512 555 0111' };
    expect(headerGroups(source({ company: null, drafter, own }))).toEqual([
      { your_name: 'Ada Lovelace' },
      { your_email: 'ada@acme.example' },
      { your_phone: '+1 512 555 0111' },
    ]);
    expect(headerGroups(source({ company: null, drafter: { email: 'ada@acme.example', first_name: ' Ada ', last_name: null }, own: EMPTY_CONTACT }))).toEqual([
      { your_name: 'Ada' },
      { your_email: 'ada@acme.example' },
    ]);
    expect(headerGroups(source({ company: null, drafter: { email: 'ada@acme.example', first_name: null, last_name: null }, own: EMPTY_CONTACT }))).toEqual([
      { your_email: 'ada@acme.example' },
    ]);
    expect(headerGroups(source({ company: null, drafter: null, own: EMPTY_CONTACT }))).toEqual([]);
  });

  it('prefers the own secondary contact of the user over the company main contact', () => {
    expect(headerGroups(source({ company: null, mainContact: grace, own: proxy }))).toEqual([contact('Alan Turing', 'alan@acme.example')]);
    const withPhone = { ...proxy, secondary_contact_phone: '+1 512 555 0122' };
    expect(headerGroups(source({ company: null, own: withPhone }))).toEqual([
      { add_secondary: 'yes', secondary_contacts: [{ contact_name: 'Alan Turing', contact_email: 'alan@acme.example', contact_phone: '+1 512 555 0122' }] },
    ]);
  });

  it('falls back to the company main contact when the user has no secondary contact', () => {
    expect(headerGroups(source({ company: null, mainContact: grace, own: EMPTY_CONTACT }))).toEqual([contact('Grace Hopper', grace.email)]);
  });
});

describe('prefillHeader', () => {
  it('fills the Contacts step of the start section', () => {
    const answers = prefillHeader(emptyAnswers(), source({ mainContact: grace }), modules([...HEADER_FIELD_IDS, ...CONTACT_IDS]));
    expect(answers.start).toEqual({
      contacts: { company_name: 'Acme Inc', company_address: 'Austin', company_phone: '+1 512 555 0100', ...contact('Grace Hopper', grace.email) },
    });
  });

  it('fills the own name, email and phone after the company fields', () => {
    const drafter = { email: 'ada@acme.example', first_name: 'Ada', last_name: 'Lovelace' };
    const own = { ...proxy, phone: '+1 512 555 0111' };
    const answers = prefillHeader(emptyAnswers(), source({ drafter, own }), modules([...HEADER_FIELD_IDS, ...OWN_FIELD_IDS, ...CONTACT_IDS]));
    expect(answers.start.contacts).toMatchObject({
      company_phone: '+1 512 555 0100',
      [OWN_NAME_FIELD_ID]: 'Ada Lovelace',
      [OWN_EMAIL_FIELD_ID]: 'ada@acme.example',
      [OWN_PHONE_FIELD_ID]: '+1 512 555 0111',
      ...contact('Alan Turing', 'alan@acme.example'),
    });
  });

  it('skips own name and email on older module revisions that only have your_phone', () => {
    const drafter = { email: 'ada@acme.example', first_name: 'Ada', last_name: 'Lovelace' };
    const own = { ...EMPTY_CONTACT, phone: '+1 512 555 0111' };
    const answers = prefillHeader(emptyAnswers(), source({ company: null, drafter, own }), modules([OWN_PHONE_FIELD_ID]));
    expect(answers.start.contacts).toEqual({ your_phone: '+1 512 555 0111' });
  });

  it('fills only the header fields the pinned module has, a contact only with both its fields', () => {
    expect(prefillHeader(emptyAnswers(), source({ mainContact: grace }), modules(['company_name', 'add_secondary'])).start).toEqual({
      contacts: { company_name: 'Acme Inc' },
    });
  });

  it('fills only what has no saved answer, and never replaces a typed or emptied one', () => {
    const answers = { ...emptyAnswers(), start: { contacts: { company_name: 'Acme West', company_phone: '', add_secondary: 'no' } } };
    const filled = prefillHeader(answers, source({ mainContact: grace }), modules([...HEADER_FIELD_IDS, ...CONTACT_IDS]));
    expect(filled.start.contacts).toEqual({ company_name: 'Acme West', company_phone: '', add_secondary: 'no', company_address: 'Austin' });
  });

  it('keeps the answers as they were when there is nothing to fill', () => {
    const answers = emptyAnswers();
    expect(prefillHeader(answers, source({ company: null }), modules([...HEADER_FIELD_IDS]))).toBe(answers);
    expect(prefillHeader(answers, source(), {})).toBe(answers);
    expect(prefillHeader(answers, source(), modules(['add_secondary']))).toBe(answers);
  });
});
