// Validates a whole order: envelope shape, then each visible section in order.
// Returns the cleaned envelope (hidden sections and layout keys dropped).
import { emptyAnswers, setSectionData } from '@/lib/flows/answers';
import { flowAnswersSchema } from '@/lib/flows/flowAnswersSchema';
import { resolveFlow } from '@/lib/flows/resolveFlow';
import { validateSection, type SectionValidation } from '@/lib/flows/validateSection';
import type { RuleResult } from '@/lib/forms/ruleTypes';
import type {
  FlowAnswers,
  FlowDefinition,
  ModuleSchemas,
  SectionPath,
} from '@/lib/flows/types';

// A rule warning still showing in a section; stored with the submission.
export type FlowWarning = RuleResult & { section: SectionPath };

export interface FlowValidationResult {
  valid: boolean;
  errors: Record<string, Record<string, string>>;
  data: FlowAnswers | null;
  warnings: FlowWarning[];
}

function envelopeErrors(raw: unknown): FlowValidationResult | null {
  const parsed = flowAnswersSchema.safeParse(raw);
  if (parsed.success) return null;
  const issues: Record<string, string> = {};
  for (const issue of parsed.error.issues) {
    issues[issue.path.join('.')] = issue.message;
  }
  return { valid: false, errors: { envelope: issues }, data: null, warnings: [] };
}

export function validateFlowSubmission(
  def: FlowDefinition,
  modules: ModuleSchemas,
  raw: unknown,
): FlowValidationResult {
  const shape = envelopeErrors(raw);
  if (shape) return shape;
  const answers = flowAnswersSchema.parse(raw) as FlowAnswers;

  let cleaned: FlowAnswers = {
    ...emptyAnswers(),
    services: { ...answers.services },
    builds: answers.builds.map((b) => ({
      id: b.id,
      type: b.type,
      name: b.name,
      dieArrival: b.dieArrival,
      modules: {},
    })),
  };
  const errors: Record<string, Record<string, string>> = {};
  const warnings: FlowWarning[] = [];

  // Fixed sections first: build sections then read the server-checked start,
  // materials and wafer prep answers (calculated values recomputed, hidden
  // answers dropped), so a linked field or rule never trusts a client value.
  const fixed = new Map(
    resolveFlow(def, modules, answers)
      .filter((section) => !section.build)
      .map((section) => [section.path, validateSection(section, answers)]),
  );
  for (const [path, result] of fixed) cleaned = setSectionData(cleaned, path, result.data);
  const checked: FlowAnswers = { ...answers, start: cleaned.start, furnished: cleaned.furnished, waferPrep: cleaned.waferPrep };

  for (const section of resolveFlow(def, modules, checked)) {
    const result = section.build ? validateSection(section, answers) : (fixed.get(section.path) as SectionValidation);
    if (Object.keys(result.errors).length > 0) errors[section.path] = result.errors;
    warnings.push(...result.warnings.map((w) => ({ ...w, section: section.path })));
    cleaned = setSectionData(cleaned, section.path, result.data);
  }

  return { valid: Object.keys(errors).length === 0, errors, data: cleaned, warnings };
}
