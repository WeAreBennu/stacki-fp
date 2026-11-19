// What a NEW build sheet draft starts with in its header (#198, #199): the
// company name, address (billing, else shipping) and main phone of the
// client's company, and the company's main contact, in the Contacts step of
// the shared-start module. Called only when the user has no draft yet
// (flowResponses.ts), so an existing draft is never overwritten. The values
// are ordinary answers from then on: the client may change them, and they
// are saved on the draft and the submission as entered, so a later company
// edit never changes old ones.
//
// The header has no field for the person filling it in (their own details
// come from their account), so the main contact goes in as the first
// secondary contact, with "Add a secondary contact?" answered yes. It is
// left out when the main contact is the person drafting, or deactivated.
//
// HeaderSource is what the prefill reads. #125 extends it with person-level
// fields (own phone): add them to HeaderSource and a group to headerGroups.

import { mainAddress } from '@/lib/companies/address';
import { memberName } from '@/lib/companies/clients/memberLabels';
import type { Company } from '@/lib/companies/types';
import type { User } from '@/lib/users/types';
import type { FlowAnswers, ModuleSchemas } from './types';

export const HEADER_MODULE = 'shared-start';
export const HEADER_STEP = 'contacts';
export const HEADER_FIELD_IDS = ['company_name', 'company_address', 'company_phone'];

export type HeaderContact = Pick<User, 'id' | 'email' | 'first_name' | 'last_name' | 'is_active'>;

export interface HeaderSource {
  company: Company | null;
  mainContact: HeaderContact | null;
  // The user the new draft is for.
  drafterId: string;
}

// Answers that go in together or not at all, keyed by field id.
type HeaderGroup = Record<string, unknown>;

function contactGroup({ mainContact, drafterId }: HeaderSource): HeaderGroup[] {
  if (!mainContact?.is_active || mainContact.id === drafterId) return [];
  const row = { contact_name: memberName(mainContact), contact_email: mainContact.email };
  return [{ add_secondary: 'yes', secondary_contacts: [row] }];
}

function companyGroups(company: Company | null): HeaderGroup[] {
  if (!company) return [];
  const values = { company_name: company.name, company_address: mainAddress(company), company_phone: company.main_phone };
  return Object.entries(values).filter(([, value]) => value).map(([id, value]) => ({ [id]: value }));
}

export function headerGroups(source: HeaderSource): HeaderGroup[] {
  return [...companyGroups(source.company), ...contactGroup(source)];
}

function headerFieldIds(modules: ModuleSchemas): Set<string> {
  const step = modules[HEADER_MODULE]?.steps.find((candidate) => candidate.id === HEADER_STEP);
  return new Set(step?.fields.map((field) => field.id) ?? []);
}

export function prefillHeader(answers: FlowAnswers, source: HeaderSource, modules: ModuleSchemas): FlowAnswers {
  const fieldIds = headerFieldIds(modules);
  const groups = headerGroups(source).filter((group) => Object.keys(group).every((id) => fieldIds.has(id)));
  if (groups.length === 0) return answers;
  const step = Object.assign({ ...answers.start[HEADER_STEP] }, ...groups);
  return { ...answers, start: { ...answers.start, [HEADER_STEP]: step } };
}
