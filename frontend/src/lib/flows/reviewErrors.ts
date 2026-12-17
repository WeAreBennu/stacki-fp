// Collects blocking validation errors and unconfirmed linked-field errors
// with jump targets back to their originating page and field.
import { pageContaining, type FlowPage } from '@/lib/flows/pages';
import { pageSteps } from '@/lib/flows/pageSteps';
import type { FlowAnswers, Section, SectionPath } from '@/lib/flows/types';
import { shouldShowField } from '@/lib/forms/conditionalLogic';
import { pendingLinkErrors } from '@/lib/forms/linkedFields';
import { sectionDisplayTitle } from './reviewView';

export interface ReviewError {
  key: string;
  pageKey: SectionPath | null;
  fieldId?: string;
  sectionTitle: string;
  message: string;
}

export function buildReviewErrors(
  sections: readonly Section[],
  pages: readonly FlowPage[],
  answers: FlowAnswers,
  formId: string,
  blockingErrors: Readonly<Record<string, Record<string, string>>>,
): ReviewError[] {
  const byPath = new Map(sections.map((s) => [s.path, s]));
  const out: ReviewError[] = [];

  for (const [secKey, fieldMap] of Object.entries(blockingErrors)) {
    const section = byPath.get(secKey as SectionPath);
    const pageKey = section ? pageContaining(pages, section.path)!.key : null;
    const sectionTitle = section ? sectionDisplayTitle(section) : 'Build sheet';
    for (const [errKey, message] of Object.entries(fieldMap)) {
      const dot = errKey.indexOf('.');
      const fieldId = section && dot >= 0 ? errKey.slice(dot + 1) : undefined;
      out.push({ key: `${secKey}:${errKey}`, pageKey, ...(fieldId ? { fieldId } : {}), sectionTitle, message });
    }
  }

  for (const page of pages) {
    for (const entry of pageSteps(page, answers, formId)) {
      const visible = entry.step.fields.filter((f) => shouldShowField(f, entry.context));
      const pending = pendingLinkErrors(visible, entry.data[entry.step.id] ?? {}, entry.context);
      for (const [fieldId, message] of Object.entries(pending)) {
        out.push({
          key: `pending:${entry.key}:${fieldId}`,
          pageKey: page.key,
          fieldId,
          sectionTitle: sectionDisplayTitle(entry.section),
          message,
        });
      }
    }
  }
  return out;
}
