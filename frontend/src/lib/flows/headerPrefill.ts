// What a build sheet draft gets in its header (#198, #199, #125): the company
// name, address (billing, else shipping), main phone and contact email of the
// client's company, and the company's main contact, in the Contacts step of
// the shared-start module. Runs each time a draft is opened (flowResponses.ts)
// and fills only fields with no answer saved yet, so details added to the
// company after the draft was started still arrive. A field the client typed
// in, or emptied (saved as ''), is left alone. The values are saved on the
// draft and the submission as ordinary answers, so a later company edit never
// changes them.
//
// Person-level fields come from the drafter's own account (#125, #222): their
// name ("Your name"), email ("Your email"), phone ("Your phone") and their
// secondary contact, which goes in as the first secondary contact with "Add a
// secondary contact?" answered yes. A user with no secondary contact of their
// own gets the company's main contact there instead (#199), unless the main
// contact is the person drafting or deactivated. The user's own contact always
// wins.

import { mainAddress } from '@/lib/companies/address';
import { memberName } from '@/lib/companies/clients/memberLabels';
import type { Company } from '@/lib/companies/types';
import type { User } from '@/lib/users/types';
import type { AccountContact } from '@/lib/validation/accountContact';
import type { FlowAnswers, ModuleSchemas } from './types';

export const HEADER_MODULE = 'shared-start';
export const HEADER_STEP = 'contacts';
export const HEADER_FIELD_IDS = ['company_name', 'company_address', 'company_phone', 'company_email'];
export const OWN_NAME_FIELD_ID = 'your_name';
export const OWN_EMAIL_FIELD_ID = 'your_email';
export const OWN_PHONE_FIELD_ID = 'your_phone';
export const OWN_FIELD_IDS = [OWN_NAME_FIELD_ID, OWN_EMAIL_FIELD_ID, OWN_PHONE_FIELD_ID] as const;

export type HeaderContact = Pick<User, 'id' | 'email' | 'first_name' | 'last_name' | 'is_active'>;
export type DrafterIdentity = Pick<User, 'email' | 'first_name' | 'last_name'>;

export interface HeaderSource {
  company: Company | null;
  mainContact: HeaderContact | null;
  // The user the draft is for, and their own contact details (#125, #222).
  drafterId: string;
  drafter?: DrafterIdentity | null;
  own: AccountContact | null;
}

// Answers that go in together or not at all, keyed by field id.
type HeaderGroup = Record<string, unknown>;

const secondaryGroup = (row: Record<string, string>): HeaderGroup[] => [{ add_secondary: 'yes', secondary_contacts: [row] }];

// The name and email are set together (profiles_secondary_contact_pair).
function ownSecondaryRow(own: AccountContact): Record<string, string> {
  const row = { contact_name: own.secondary_contact_name as string, contact_email: own.secondary_contact_email as string };
  return own.secondary_contact_phone ? { ...row, contact_phone: own.secondary_contact_phone } : row;
}

function contactGroup({ mainContact, drafterId, own }: HeaderSource): HeaderGroup[] {
  if (own?.secondary_contact_name) return secondaryGroup(ownSecondaryRow(own));
  if (!mainContact?.is_active || mainContact.id === drafterId) return [];
  return secondaryGroup({ contact_name: memberName(mainContact), contact_email: mainContact.email });
}

function ownName(drafter: DrafterIdentity | null | undefined): string {
  if (!drafter) return '';
  return [drafter.first_name, drafter.last_name].map((part) => part?.trim()).filter(Boolean).join(' ');
}

function ownGroups(drafter: DrafterIdentity | null | undefined, own: AccountContact | null): HeaderGroup[] {
  const values = {
    [OWN_NAME_FIELD_ID]: ownName(drafter),
    [OWN_EMAIL_FIELD_ID]: drafter?.email?.trim() ?? '',
    [OWN_PHONE_FIELD_ID]: own?.phone ?? '',
  };
  return Object.entries(values).filter(([, value]) => value).map(([id, value]) => ({ [id]: value }));
}

function companyGroups(company: Company | null): HeaderGroup[] {
  if (!company) return [];
  const values = { company_name: company.name, company_address: mainAddress(company), company_phone: company.main_phone, company_email: company.contact_email };
  return Object.entries(values).filter(([, value]) => value).map(([id, value]) => ({ [id]: value }));
}

export function headerGroups(source: HeaderSource): HeaderGroup[] {
  return [...companyGroups(source.company), ...ownGroups(source.drafter, source.own), ...contactGroup(source)];
}

function headerFieldIds(modules: ModuleSchemas): Set<string> {
  const step = modules[HEADER_MODULE]?.steps.find((candidate) => candidate.id === HEADER_STEP);
  return new Set(step?.fields.map((field) => field.id) ?? []);
}

export function prefillHeader(answers: FlowAnswers, source: HeaderSource, modules: ModuleSchemas): FlowAnswers {
  const fieldIds = headerFieldIds(modules);
  const saved = answers.start?.[HEADER_STEP] ?? {};
  const fillable = (id: string) => fieldIds.has(id) && saved[id] === undefined;
  const groups = headerGroups(source).filter((group) => Object.keys(group).every(fillable));
  if (groups.length === 0) return answers;
  const step = Object.assign({ ...saved }, ...groups);
  return { ...answers, start: { ...answers.start, [HEADER_STEP]: step } };
}
