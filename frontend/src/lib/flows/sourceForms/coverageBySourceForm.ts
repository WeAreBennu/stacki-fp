import { SOURCE_FORMS, SOURCE_FORM_TITLES, type ModuleOutline, type SourceForm, type SourceFormMapping } from './types';

export interface CoverageRow {
  moduleSlug: string;
  moduleName: string;
  stepId: string;
  stepTitle: string;
  fieldIds: string[];
  evidence: string;
  inferred: boolean;
}

export interface FormCoverage {
  form: SourceForm;
  title: string;
  rows: CoverageRow[];
  fieldCount: number;
}

// Every module step paired with each claim the mapping makes about it, in
// module and step order. Steps the mapping lacks are left out (see mappingGaps).
function allRows(modules: readonly ModuleOutline[], mapping: SourceFormMapping) {
  return modules.flatMap((m) =>
    m.steps.flatMap((step) =>
      (mapping[m.slug]?.[step.id] ?? []).map((source) => ({
        forms: source.forms,
        row: {
          moduleSlug: m.slug, moduleName: m.name, stepId: step.id, stepTitle: step.title,
          fieldIds: step.fields.map((f) => f.id), evidence: source.evidence, inferred: source.inferred,
        },
      })),
    ),
  );
}

// Per source form, the module steps that cover it and how many fields they hold.
export function coverageBySourceForm(modules: readonly ModuleOutline[], mapping: SourceFormMapping): FormCoverage[] {
  const rows = allRows(modules, mapping);
  return SOURCE_FORMS.map((form) => {
    const formRows = rows.filter((r) => r.forms.includes(form)).map((r) => r.row);
    const fieldCount = formRows.reduce((sum, r) => sum + r.fieldIds.length, 0);
    return { form, title: SOURCE_FORM_TITLES[form], rows: formRows, fieldCount };
  });
}
