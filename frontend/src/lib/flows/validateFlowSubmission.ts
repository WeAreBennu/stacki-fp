// Validates a whole order: envelope shape, then each visible section in order.
// Returns the cleaned envelope (hidden sections and layout keys dropped).
import { emptyAnswers, setSectionData } from '@/lib/flows/answers';
import { flowAnswersSchema } from '@/lib/flows/flowAnswersSchema';
import { resolveFlow } from '@/lib/flows/resolveFlow';
import { validateSection } from '@/lib/flows/validateSection';
import type {
  FlowAnswers,
  FlowDefinition,
  ModuleSchemas,
} from '@/lib/flows/types';

export interface FlowValidationResult {
  valid: boolean;
  errors: Record<string, Record<string, string>>;
  data: FlowAnswers | null;
}

function envelopeErrors(raw: unknown): FlowValidationResult | null {
  const parsed = flowAnswersSchema.safeParse(raw);
  if (parsed.success) return null;
  const issues: Record<string, string> = {};
  for (const issue of parsed.error.issues) {
    issues[issue.path.join('.')] = issue.message;
  }
  return { valid: false, errors: { envelope: issues }, data: null };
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

  for (const section of resolveFlow(def, modules, answers)) {
    const result = validateSection(section, answers);
    if (Object.keys(result.errors).length > 0) errors[section.path] = result.errors;
    cleaned = setSectionData(cleaned, section.path, result.data);
  }

  return { valid: Object.keys(errors).length === 0, errors, data: cleaned };
}
