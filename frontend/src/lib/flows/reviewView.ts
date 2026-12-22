// Builds the client-visible review model: active sections and grouped attachments.
import { buildDisplayName } from '@/lib/flows/builds';
import { sectionData } from '@/lib/flows/answers';
import { BUILD_TYPE_LABELS, DIE_ARRIVAL_LABELS } from '@/lib/flows/buildSheet';
import { pageContaining, type FlowPage } from '@/lib/flows/pages';
import { linkedSectionData } from '@/lib/flows/sectionLinks';
import type { FlowAnswers, Section, SectionPath } from '@/lib/flows/types';
import { shouldShowField, shouldShowStep } from '@/lib/forms/conditionalLogic';
import type { EvaluationContext, UploadedFileRef } from '@/lib/forms/types';
import { formatFieldValue, type ReviewValue } from './reviewFormat';

export interface ReviewField {
  key: string;
  label: string;
  value: ReviewValue;
}

export interface ReviewSection {
  path: SectionPath;
  pageKey: SectionPath;
  firstFieldId?: string;
  title: string;
  fullTitle: string;
  group?: string;
  fields: ReviewField[];
}

export interface ReviewAttachmentGroup {
  key: string;
  pageKey: SectionPath;
  sectionTitle: string;
  fieldId: string;
  fieldLabel: string;
  files: UploadedFileRef[];
}

export interface ReviewModel {
  sections: ReviewSection[];
  attachments: ReviewAttachmentGroup[];
}

export function sectionDisplayTitle(section: Pick<Section, 'title' | 'build'>): string {
  return section.build ? `${section.build.name}, ${section.title}` : section.title;
}

function servicesFields(answers: FlowAnswers): ReviewField[] {
  const fields: ReviewField[] = [
    { key: 'services.waferPrep', label: 'Wafer prep', value: { kind: 'text', text: answers.services.waferPrep ? 'Yes' : 'No' } },
  ];
  for (const build of answers.builds) {
    const name = buildDisplayName(answers.builds, build);
    fields.push(
      { key: `services.${build.id}.type`, label: `${name}: type`, value: { kind: 'text', text: BUILD_TYPE_LABELS[build.type] } },
      {
        key: `services.${build.id}.dieArrival`,
        label: `${name}: die arrival`,
        value: build.dieArrival ? { kind: 'text', text: DIE_ARRIVAL_LABELS[build.dieArrival] } : { kind: 'empty' },
      },
    );
  }
  return fields;
}

export function buildReviewModel(
  sections: readonly Section[],
  pages: readonly FlowPage[],
  answers: FlowAnswers,
): ReviewModel {
  const attachments: ReviewAttachmentGroup[] = [];
  const items = sections.map((section): ReviewSection => {
    const pageKey = pageContaining(pages, section.path)!.key;
    const fullTitle = sectionDisplayTitle(section);
    if (section.path === 'services') {
      return { path: section.path, pageKey, title: section.title, fullTitle, fields: servicesFields(answers) };
    }
    const data = linkedSectionData(section.steps, sectionData(answers, section.path), section.scope, false);
    const fields: ReviewField[] = [];
    let firstFieldId: string | undefined;

    section.steps.forEach((step, index) => {
      if (step.internal || step.disabled) return;
      const context: EvaluationContext = { formData: data, currentStep: index, scope: section.scope };
      if (index > 0 && !shouldShowStep(step, context)) return;
      for (const field of step.fields) {
        if (field.internal || field.disabled || field.type === 'info') continue;
        if (!shouldShowField(field, context)) continue;
        if (!firstFieldId && section.path !== pageKey) firstFieldId = field.id;
        const value = formatFieldValue(field, data[step.id]);
        const key = `${section.path}.${step.id}.${field.id}`;
        fields.push({ key, label: field.label, value });
        if (value.kind === 'files') {
          attachments.push({ key, pageKey, sectionTitle: fullTitle, fieldId: field.id, fieldLabel: field.label, files: value.files });
        }
      }
    });

    return {
      path: section.path, pageKey, ...(firstFieldId ? { firstFieldId } : {}),
      title: section.title, fullTitle, ...(section.build ? { group: section.build.name } : {}), fields,
    };
  });
  return { sections: items, attachments };
}
