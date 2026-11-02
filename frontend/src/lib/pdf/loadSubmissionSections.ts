// Resolves a submission's answers into printable sections. A flow
// submission (module_revisions set) is resolved against the module
// revisions it was pinned to at submit time; a plain form submission has
// no module_revisions and is read directly off its form_data, the same
// way the admin view (SubmissionFormData.tsx) does.
import { loadPinnedModules } from '@/lib/flows/flowService';
import { flowSectionsView } from '@/lib/flows/flowSectionsView';
import { BUILD_SHEET_FLOW } from '@/lib/flows/buildSheet';
import { buildGenericSections } from './buildGenericSections';
import type { ModulePins } from '@/lib/flows/types';
import type { FlowAnswers } from '@/lib/flows/types';
import type { PdfSection } from './types';

interface FlowSubmission {
  module_revisions?: ModulePins | null;
  form_data: Record<string, any>;
}

export async function loadSubmissionSections(submission: FlowSubmission): Promise<PdfSection[]> {
  if (!submission.module_revisions) return buildGenericSections(submission.form_data);

  const modules = await loadPinnedModules(submission.module_revisions);
  const sections = flowSectionsView(BUILD_SHEET_FLOW, modules, submission.form_data as FlowAnswers);

  return sections.map(({ title, group, fields }) => ({
    title,
    ...(group ? { group } : {}),
    fields: fields.map(({ label, value }) => ({ label, value })),
  }));
}
