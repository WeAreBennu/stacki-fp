// Who may see an ITAR controlled submission. Mirrors the RLS policies in
// 20260925120000_itar_controls.sql, since the API reads with the service
// role and so has to apply the same rule itself.

interface ControlledRecord {
  user_id: string;
  itar_controlled?: boolean;
}

export function canViewSubmission(user: App.Locals['user'], record: ControlledRecord): boolean {
  if (!user) return false;
  if (!record.itar_controlled || record.user_id === user.id) return true;
  return user.role !== 'client' && user.usPerson;
}
