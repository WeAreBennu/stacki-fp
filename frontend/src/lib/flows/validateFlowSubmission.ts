// Validates a whole order: envelope shape, then each visible section in order.
// Returns the cleaned envelope (hidden sections and layout keys dropped).
import { emptyAnswers, setSectionData } from '@/lib/flows/answers';
import { blockingSectionErrors, branchingFieldsOf } from '@/lib/flows/branching';
import { flowDraftSchema } from '@/lib/flows/flowAnswersSchema';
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
  // True when no blocking errors remain (non-branching entry errors do not block submit).
  valid: boolean;
  // All validation errors per section (entry errors and blocking errors), used to flag sections.
  errors: Record<string, Record<string, string>>;
  // Errors that block submission: envelope shape, services errors, unknown fields, and unanswered branching questions.
  blockingErrors: Record<string, Record<string, string>>;
  data: FlowAnswers | null;
  warnings: FlowWarning[];
}

// The draft shape: a build with no name is reported by the services section,
// next to every other section's errors, and still blocks the submit.
function envelopeErrors(raw: unknown): FlowValidationResult | null {
  const parsed = flowDraftSchema.safeParse(raw);
  if (parsed.success) return null;
  const issues: Record<string, string> = {};
  for (const issue of parsed.error.issues) {
    issues[issue.path.join('.')] = issue.message;
  }
  return {
    valid: false,
    errors: { envelope: issues },
    blockingErrors: { envelope: issues },
    data: null,
    warnings: [],
  };
}

function unknownFieldErrors(errors: Record<string, string>): Record<string, string> {
  const unknown: Record<string, string> = {};
  for (const [key, message] of Object.entries(errors)) {
    if (message.startsWith('Unknown field: ')) unknown[key] = message;
  }
  return unknown;
}

export function validateFlowSubmission(
  def: FlowDefinition,
  modules: ModuleSchemas,
  raw: unknown,
): FlowValidationResult {
  const shape = envelopeErrors(raw);
  if (shape) return shape;
  const answers = flowDraftSchema.parse(raw) as FlowAnswers;
  const branching = branchingFieldsOf(def, modules);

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
  const blockingErrors: Record<string, Record<string, string>> = {};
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
    const blocking = {
      ...unknownFieldErrors(result.errors),
      ...blockingSectionErrors(section, answers, branching),
    };
    const merged = { ...blocking, ...result.errors };
    if (Object.keys(merged).length > 0) errors[section.path] = merged;
    if (Object.keys(blocking).length > 0) blockingErrors[section.path] = blocking;
    warnings.push(...result.warnings.map((w) => ({ ...w, section: section.path })));
    cleaned = setSectionData(cleaned, section.path, result.data);
  }

  return { valid: Object.keys(blockingErrors).length === 0, errors, blockingErrors, data: cleaned, warnings };
}
