// Admin view of a build sheet order: its resolved sections in flow order, each
// with the answers stored for it. Pure: reads the flow, schemas and answers only.
import { resolveFlow } from '@/lib/flows/resolveFlow';
import { sectionData } from '@/lib/flows/answers';
import { BUILD_TYPE_LABELS, DIE_ARRIVAL_LABELS } from '@/lib/flows/buildSheet';
import type { FormField } from '@/lib/forms/types';
import type {
  FlowAnswers,
  FlowDefinition,
  ModuleSchemas,
  Section,
  SectionPath,
} from '@/lib/flows/types';

export interface FlowSectionView {
  path: SectionPath;
  title: string;
  group?: string;
  fields: Array<{ key: string; label: string; value: unknown }>;
}

const hasValue = (value: unknown) => value !== undefined && value !== null && value !== '';

// A select/radio/checkbox field stores its option value(s); the view shows
// the option label instead, e.g. "waffle_pack" -> "Waffle pack".
function optionLabelOf(field: FormField, value: unknown): unknown {
  if (!field.options) return value;
  const labels = new Map(field.options.map((option) => [option.value, option.label]));
  return Array.isArray(value)
    ? value.map((item) => labels.get(String(item)) ?? item)
    : (labels.get(String(value)) ?? value);
}

function servicesFields(answers: FlowAnswers): FlowSectionView['fields'] {
  const fields: FlowSectionView['fields'] = [
    { key: 'services.waferPrep', label: 'Wafer prep', value: answers.services.waferPrep ? 'Yes' : 'No' },
  ];
  for (const build of answers.builds) {
    fields.push(
      { key: `services.${build.id}.type`, label: `${build.name}: type`, value: BUILD_TYPE_LABELS[build.type] },
      {
        key: `services.${build.id}.dieArrival`,
        label: `${build.name}: die arrival`,
        value: build.dieArrival ? DIE_ARRIVAL_LABELS[build.dieArrival] : 'Not set',
      },
    );
  }
  return fields;
}

function stepFields(section: Section, answers: FlowAnswers): FlowSectionView['fields'] {
  const data = sectionData(answers, section.path);
  return section.steps.flatMap((step) =>
    step.fields
      .filter((field) => hasValue(data[step.id]?.[field.id]))
      .map((field) => ({
        key: `${section.path}.${step.id}.${field.id}`,
        label: field.label,
        value: optionLabelOf(field, data[step.id][field.id]),
      })),
  );
}

function viewOf(section: Section, answers: FlowAnswers): FlowSectionView {
  return {
    path: section.path,
    title: section.title,
    ...(section.build ? { group: section.build.name } : {}),
    fields: section.path === 'services' ? servicesFields(answers) : stepFields(section, answers),
  };
}

export function flowSectionsView(
  def: FlowDefinition,
  modules: ModuleSchemas,
  answers: FlowAnswers,
): FlowSectionView[] {
  return resolveFlow(def, modules, answers).map((section) => viewOf(section, answers));
}
