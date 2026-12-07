// The draft a client gets when duplicating a past build sheet (Phase II SOW
// 3b). Only the answers are copied: they are upgraded from the submission's
// flow version to the current one, then trimmed to what the client sees in
// the latest modules (switched-off and internal parts, #123 and #121, never
// reach the draft). The draft opens at the start of the flow. Pure: the
// caller loads the modules and saves the result.
import { activeModules } from '@/lib/flows/activeModules';
import { clientModules } from '@/lib/flows/clientModules';
import { flowAnswersSchema } from '@/lib/flows/flowAnswersSchema';
import { migrateFlowAnswers } from '@/lib/flows/migrateFlowAnswers';
import { START } from '@/lib/flows/navigation';
import { clientVisibleAnswers } from '@/lib/flows/duplicate/clientVisibleAnswers';
import type { FlowAnswers, FlowDefinition, FlowPosition, ModuleSchemas } from '@/lib/flows/types';

export interface DuplicateSource {
  // The submission's answers as stored (form_data).
  answers: unknown;
  // The flow version the submission was made on; legacy rows have none.
  flowVersion: number | null;
}

export interface DuplicateDraft {
  answers: FlowAnswers;
  position: FlowPosition;
}

// The new draft, or null when the stored answers are not a build sheet order.
export function buildDuplicateDraft(
  def: FlowDefinition,
  latestModules: ModuleSchemas,
  source: DuplicateSource,
): DuplicateDraft | null {
  const migrated = migrateFlowAnswers(source.answers, source.flowVersion ?? 1, def.version);
  const parsed = flowAnswersSchema.safeParse(migrated);
  if (!parsed.success) return null;
  const visible = clientModules(activeModules(latestModules));
  return {
    answers: clientVisibleAnswers(def, visible, parsed.data as FlowAnswers),
    position: { ...START },
  };
}
