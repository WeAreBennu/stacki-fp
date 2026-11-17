// Pure rules for scripts/sweep-qa-data.ts: which users, forms and uploads are
// leftovers from earlier QA runs. No I/O, so they can be unit tested
// (frontend/tests/unit/scripts/qaSweep.test.ts).
//
// Every row the QA suite creates carries the run's id, `e2e-<base36>`
// (RUN_ID in frontend/tests/e2e/qa/support/env.ts). A run that finishes
// deletes its own rows in afterAll; these rules catch what an interrupted
// run left behind. The seeded QA accounts and the real build sheet modules
// never match.

/** The one long-lived QA fixture (tests/e2e/qa/support/cleanup.ts). Never swept. */
export const QA_VERSIONED_FIXTURE = 'e2e-fixture versioned submission';

const SWEPT_USER_EMAILS = [
  /^e2e-[a-z0-9]+-.+@example\.com$/i, // runEmail() in tests/e2e/qa/support/provision.ts
  /^api-[a-z0-9]+@api-test\.example\.com$/i, // old API integration tests
];

const SWEPT_FORM_NAMES = [
  /^e2e-[a-z0-9]+[ -]/i, // `${RUN_ID} ...` and `${RUN_ID}-...`
  /^API api-[a-z0-9]+ /, // old API integration tests
];

export function isSweptUserEmail(email: string): boolean {
  return SWEPT_USER_EMAILS.some(pattern => pattern.test(email));
}

export function isSweptFormName(name: string): boolean {
  return name !== QA_VERSIONED_FIXTURE && SWEPT_FORM_NAMES.some(pattern => pattern.test(name));
}

/**
 * Upload paths are `<userId>/<formId>/<fieldId>/<file>`
 * (src/lib/storage/buildSheetUploads.ts). Returns the paths that belong to a
 * swept user or to a form that no longer exists (builder previews use
 * `preview` as the form segment, so they always go). Paths in any other shape
 * are kept.
 */
export function uploadsToSweep(
  paths: readonly string[],
  liveFormIds: ReadonlySet<string>,
  sweptUserIds: ReadonlySet<string>,
): string[] {
  return paths.filter(path => {
    const [userId, formId, ...rest] = path.split('/');
    if (!userId || !formId || rest.length === 0) return false;
    return sweptUserIds.has(userId) || !liveFormIds.has(formId);
  });
}
