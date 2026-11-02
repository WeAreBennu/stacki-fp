// Restores an earlier revision of a form. The restore is itself a new
// revision (and an audited UPDATE), so nothing in the history is lost.

import { getFormSchemaVersion } from './formSchemaVersions';
import { updateFormSchema } from './formService';
import { FormVersionNotFoundError } from './formErrors';
import type { FormSchema } from './types';

export async function rollbackFormSchema(
  formId: string,
  revision: number,
  context: { editedBy: string; editReason?: string }
): Promise<FormSchema> {
  const target = await getFormSchemaVersion(formId, revision);
  if (!target) {
    throw new FormVersionNotFoundError();
  }

  return updateFormSchema(
    formId,
    {
      name: target.name,
      description: target.description ?? undefined,
      documentNumber: target.document_number ?? undefined,
      documentRevision: target.document_revision ?? undefined,
      version: target.version,
      steps: target.steps,
    },
    {
      editedBy: context.editedBy,
      editReason: context.editReason ?? `Rollback to revision ${revision}`,
    }
  );
}
