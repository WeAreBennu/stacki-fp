// Resolves a submission's answers into printable sections. A flow
// submission (module_revisions set) is resolved against the module
// revisions it was pinned to at submit time; a plain form submission has
// no module_revisions and is read directly off its form_data, the same
// way the admin view (SubmissionFormData.tsx) does.
import { loadPinnedModules } from '@/lib/flows/flowService';
import { flowSectionsView } from '@/lib/flows/flowSectionsView';
import { BUILD_SHEET_FLOW } from '@/lib/flows/buildSheet';
import { buildGenericSections } from './buildGenericSections';
import { clientModules } from '@/lib/flows/clientModules';
import { withInternalData, type InternalData } from '@/lib/flows/internalData';
import type { ModulePins } from '@/lib/flows/types';
import type { FlowAnswers } from '@/lib/flows/types';
import type { PdfSection } from './types';

interface FlowSubmission {
  module_revisions?: ModulePins | null;
  form_data: Record<string, any>;
}

// Who reads the sections (#121): a client never sees internal (QP only)
// steps or fields; staff see them with the internal values in place.
export type SectionsAudience = { kind: 'client' } | { kind: 'staff'; internal: InternalData };

export const CLIENT_AUDIENCE: SectionsAudience = { kind: 'client' };

export async function loadSubmissionSections(
  submission: FlowSubmission,
  audience: SectionsAudience,
): Promise<PdfSection[]> {
  if (!submission.module_revisions) return buildGenericSections(submission.form_data);

  const pinned = await loadPinnedModules(submission.module_revisions);
  const answers = submission.form_data as FlowAnswers;
  const sections =
    audience.kind === 'client'
      ? flowSectionsView(BUILD_SHEET_FLOW, clientModules(pinned), answers)
      : flowSectionsView(BUILD_SHEET_FLOW, pinned, withInternalData(answers, audience.internal));

  return sections.map(({ title, group, fields }) => ({
    title,
    ...(group ? { group } : {}),
    fields: fields.map(({ label, value }) => ({ label, value })),
  }));
}
