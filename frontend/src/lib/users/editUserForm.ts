// The Edit user dialog's fields as a form sees them (#197): the values to
// start from, and what to send when it is saved: only the fields that differ
// from the user, checked with the same schema the API uses. A client must
// keep a company (#198); the API refuses that too.

import { COMPANY_REQUIRED_MESSAGE, updateUserSchema } from './validation';
import { userChanges } from './editUser';
import { issueErrors, type FieldErrors } from './accountForm';
import type { UpdateUserInput, User } from './types';

export type EditUserField = 'first_name' | 'last_name' | 'job_title' | 'company_id' | 'email';
export type EditUserValues = Record<EditUserField, string>;

export type EditUserChanges = { ok: true; changes: UpdateUserInput } | { ok: false; errors: FieldErrors };

export function editUserValues(user: User): EditUserValues {
  return {
    first_name: user.first_name ?? '',
    last_name: user.last_name ?? '',
    job_title: user.job_title ?? '',
    company_id: user.company_id ?? '',
    email: user.email,
  };
}

export function editUserChanges(user: User, values: EditUserValues): EditUserChanges {
  const parsed = updateUserSchema.safeParse(values);
  if (!parsed.success) return { ok: false, errors: issueErrors(parsed.error.issues) };
  if (user.role === 'client' && parsed.data.company_id === null) {
    return { ok: false, errors: { company_id: COMPANY_REQUIRED_MESSAGE } };
  }
  return { ok: true, changes: userChanges(user, parsed.data).new as UpdateUserInput };
}
