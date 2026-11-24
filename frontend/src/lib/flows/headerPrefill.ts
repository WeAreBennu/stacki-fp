// What a NEW build sheet draft starts with in its header (#198): the
// company name, address (billing, else shipping) and main phone of the
// client's company, in the Contacts step of the shared-start module. Called
// only when the user has no draft yet (flowResponses.ts), so an existing
// draft is never overwritten. The values are ordinary answers from then on:
// the client may change them, and they are saved on the draft and the
// submission as entered, so a later company edit never changes old ones.
//
// HeaderSource is what the prefill reads. #125 extends it with person-level
// fields (own phone, secondary contact): add them to HeaderSource and to
// headerValues, and their field ids to HEADER_FIELD_IDS.

import { mainAddress } from '@/lib/companies/address';
import type { Company } from '@/lib/companies/types';
import type { FlowAnswers, ModuleSchemas } from './types';

export const HEADER_MODULE = 'shared-start';
export const HEADER_STEP = 'contacts';
export const HEADER_FIELD_IDS = ['company_name', 'company_address', 'company_phone'];

export interface HeaderSource {
  company: Company | null;
}

const present = (values: Record<string, string | null>) =>
  Object.fromEntries(Object.entries(values).filter(([, value]) => value)) as Record<string, string>;

export function headerValues({ company }: HeaderSource): Record<string, string> {
  if (!company) return {};
  return present({ company_name: company.name, company_address: mainAddress(company), company_phone: company.main_phone });
}

function headerFieldIds(modules: ModuleSchemas): Set<string> {
  const step = modules[HEADER_MODULE]?.steps.find((candidate) => candidate.id === HEADER_STEP);
  return new Set(step?.fields.map((field) => field.id) ?? []);
}

export function prefillHeader(answers: FlowAnswers, source: HeaderSource, modules: ModuleSchemas): FlowAnswers {
  const fieldIds = headerFieldIds(modules);
  const values = Object.entries(headerValues(source)).filter(([id]) => fieldIds.has(id));
  if (values.length === 0) return answers;
  const step = { ...answers.start[HEADER_STEP], ...Object.fromEntries(values) };
  return { ...answers, start: { ...answers.start, [HEADER_STEP]: step } };
}
