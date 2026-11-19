// Why an admin may not make this change to their own account, or null. Like
// deleting or deactivating yourself, changing your own role or active status
// could lock every admin out; your own details and email stay editable.

import type { UpdateUserInput } from './types';

export function selfEditRefusal(actorId: string, userId: string, input: UpdateUserInput): string | null {
  if (actorId !== userId) return null;
  if (input.role !== undefined) return "You can't change your own role";
  if (input.is_active !== undefined) return "You can't deactivate or reactivate your own account";
  return null;
}
