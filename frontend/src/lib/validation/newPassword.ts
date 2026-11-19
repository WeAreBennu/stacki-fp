// Checks of a new password, shared by the browser and the server:
//   - "choose your new password" (new + confirm) on the account step
//     (/auth/signup). The server also checks it differs from the current one.
//   - "change password" on My account (/account): current + new + confirm.
//     The server also checks the current password is right.

import { z } from 'zod';
import { passwordSchema } from '@/lib/users/validation';

export type NewPasswordField = 'new_password' | 'confirm_password';
export type ChangePasswordField = 'current_password' | NewPasswordField;
export type ChangePasswordValues = Record<ChangePasswordField, string>;

export const SAME_PASSWORD_MESSAGE = 'Choose a password different from your current one';

export function newPasswordErrors(password: string, confirm: string): Partial<Record<NewPasswordField, string>> {
  const strength = passwordSchema.safeParse(password);
  if (!strength.success) return { new_password: strength.error.issues[0].message };
  if (password !== confirm) return { confirm_password: 'The passwords do not match' };
  return {};
}

// The JSON body of PUT /api/profile/password. Lengths only bound the input;
// the strength rules are in changePasswordErrors.
export const changePasswordBodySchema = z
  .object({ current_password: z.string().max(128), new_password: z.string().max(128), confirm_password: z.string().max(128) })
  .strict();

export function changePasswordErrors(values: ChangePasswordValues): Partial<Record<ChangePasswordField, string>> {
  if (!values.current_password) return { current_password: 'Enter your current password', ...newPasswordErrors(values.new_password, values.confirm_password) };
  const errors = newPasswordErrors(values.new_password, values.confirm_password);
  if (Object.keys(errors).length === 0 && values.new_password === values.current_password) return { new_password: SAME_PASSWORD_MESSAGE };
  return errors;
}
