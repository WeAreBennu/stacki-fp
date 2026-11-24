// The HTTP replies of the company API (/api/companies*): what each rule's
// result and each validation failure look like to the browser. Field errors
// carry the field name in `details`, as the user API does.

import type { ZodError } from 'zod';
import type { CreateCompanyResult } from './createCompany';
import type { EditCompanyResult } from './editCompany';
import type { RemoveCompanyResult } from './removeCompany';

export const NAME_TAKEN_MESSAGE = 'Another company already has that name';
export const NOT_FOUND_MESSAGE = 'Company not found';
export const NOT_A_MEMBER_MESSAGE = 'The main contact must be one of the company users';

export const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

const nameTaken = () => json({ error: NAME_TAKEN_MESSAGE, details: [{ path: ['name'], message: NAME_TAKEN_MESSAGE }] }, 409);

export function validationResponse(error: ZodError): Response {
  return json({ error: 'Validation failed', details: error.issues.map(({ path, message }) => ({ path, message })) }, 400);
}

export function createCompanyResponse(result: CreateCompanyResult): Response {
  return result.ok ? json(result.company, 201) : nameTaken();
}

export function editCompanyResponse(result: EditCompanyResult): Response {
  if (result.ok) return json(result.company);
  if (result.reason === 'not_member') {
    return json({ error: NOT_A_MEMBER_MESSAGE, details: [{ path: ['main_contact_id'], message: NOT_A_MEMBER_MESSAGE }] }, 400);
  }
  return result.reason === 'not_found' ? json({ error: NOT_FOUND_MESSAGE }, 404) : nameTaken();
}

export function inUseMessage({ users, submissions }: { users: number; submissions: number }): string {
  const plural = (count: number, noun: string) => `${count} ${noun}${count === 1 ? '' : 's'}`;
  return `This company has ${plural(users, 'user')} and ${plural(submissions, 'submission')}, so it cannot be deleted. Deactivate it instead.`;
}

export function removeCompanyResponse(result: RemoveCompanyResult): Response {
  if (result.ok) return new Response(null, { status: 204 });
  if (result.reason === 'not_found') return json({ error: NOT_FOUND_MESSAGE }, 404);
  return json({ error: inUseMessage(result.usage), usage: result.usage }, 409);
}
