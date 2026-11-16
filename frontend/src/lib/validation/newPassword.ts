// Client-side check of "choose your new password" (new + confirm) on the
// account page. The server checks the strength again and that it differs
// from the temporary password.

import { passwordSchema } from '@/lib/users/validation';

export type NewPasswordField = 'new_password' | 'confirm_password';

export function newPasswordErrors(password: string, confirm: string): Partial<Record<NewPasswordField, string>> {
  const strength = passwordSchema.safeParse(password);
  if (!strength.success) return { new_password: strength.error.issues[0].message };
  if (password !== confirm) return { confirm_password: 'The passwords do not match' };
  return {};
}
