// Resolves a flow submission's answers into printable sections, against
// the module revisions it was pinned to at submit time. Non-flow (legacy)
// submissions have no module_revisions and print with no sections.
import { loadPinnedModules } from '@/lib/flows/flowService';
import { flowSectionsView } from '@/lib/flows/flowSectionsView';
import { BUILD_SHEET_FLOW } from '@/lib/flows/buildSheet';
import type { ModulePins } from '@/lib/flows/types';
import type { FlowAnswers } from '@/lib/flows/types';
import type { PdfSection } from './types';

interface FlowSubmission {
  module_revisions?: ModulePins | null;
  form_data: Record<string, any>;
}

export async function loadSubmissionSections(submission: FlowSubmission): Promise<PdfSection[]> {
  if (!submission.module_revisions) return [];

  const modules = await loadPinnedModules(submission.module_revisions);
  const sections = flowSectionsView(BUILD_SHEET_FLOW, modules, submission.form_data as FlowAnswers);

  return sections.map(({ title, group, fields }) => ({
    title,
    ...(group ? { group } : {}),
    fields: fields.map(({ label, value }) => ({ label, value })),
  }));
}
