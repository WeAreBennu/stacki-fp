// A user who leaves their company (moved or unlinked, #199) stops being its
// main contact: the database clears companies.main_contact_id in the same
// write (20261120120000_company_clients.sql). These helpers note, before the
// write, which company that was, and afterwards record the cleared main
// contact in the audit log under the admin who made the change.

export interface MainContactDeps {
  // The company whose main contact this user is, or null.
  mainContactCompany: (userId: string) => Promise<string | null>;
  auditMainContactCleared: (entry: { actorId: string; userId: string; companyId: string }) => Promise<void>;
}

// Which company loses its main contact when `changes` are written: only a
// company change can do that.
export function mainContactAtRisk(deps: MainContactDeps, userId: string, changes: object): Promise<string | null> {
  return 'company_id' in changes ? deps.mainContactCompany(userId) : Promise.resolve(null);
}

export async function recordMainContactLoss(
  deps: MainContactDeps,
  { actorId, userId, companyId }: { actorId: string; userId: string; companyId: string | null },
): Promise<void> {
  if (companyId) await deps.auditMainContactCleared({ actorId, userId, companyId });
}
