// Zod schema for a step's cross-field rules (ruleTypes.ts), and the check
// that each rule is anchored on a field of its step. The showIf schema is
// passed in so this module does not import validation.ts back.
import { z } from 'zod';

const operandSchema = z.union([
  z.object({ ref: z.string().min(1), aggregate: z.enum(['any', 'all', 'sum']), child: z.string().min(1) }).strict(),
  z.object({ ref: z.string().min(1), aggregate: z.literal('total') }).strict(),
  z.object({ ref: z.string().min(1) }).strict(),
  z.object({ value: z.union([z.number(), z.string()]), unit: z.string().min(1).optional() }).strict(),
]);

const actionSchema = z.union([
  z.object({ kind: z.literal('addService'), service: z.literal('waferPrep'), label: z.string().min(1) }).strict(),
  z
    .object({
      kind: z.literal('goTo'),
      section: z.enum(['start', 'furnished', 'waferPrep']),
      field: z.string().min(1).optional(),
      label: z.string().min(1),
    })
    .strict(),
]);

export function rulesSchema<T extends z.ZodTypeAny>(showIf: T) {
  return z.array(
    z
      .object({
        id: z.string().min(1),
        field: z.string().min(1),
        left: operandSchema.optional(),
        operator: z.enum(['eq', 'neq', 'gt', 'gte', 'lt', 'lte']),
        right: operandSchema,
        when: showIf.optional(),
        severity: z.enum(['error', 'review', 'warning']),
        message: z.string().trim().min(1, 'A rule needs a message'),
        action: actionSchema.optional(),
      })
      .strict(),
  );
}

interface StepShape {
  fields: Array<{ id: string; type: string }>;
  rules?: Array<{ id: string; field: string }>;
}

// Rule ids are unique in the step; a rule anchors on one of its fields, and a
// row rule ("<group>.<child>") on a group.
export function checkRuleAnchors(step: StepShape, ctx: z.RefinementCtx): void {
  const seen = new Set<string>();
  for (const rule of step.rules ?? []) {
    if (seen.has(rule.id)) ctx.addIssue({ code: 'custom', message: `Rule ID "${rule.id}" is used more than once in this step` });
    seen.add(rule.id);
    const [fieldId, childId] = rule.field.split('.');
    const field = step.fields.find((f) => f.id === fieldId);
    if (!field) {
      ctx.addIssue({ code: 'custom', message: `Rule "${rule.id}" is on unknown field "${fieldId}"` });
    } else if (childId && field.type !== 'group') {
      ctx.addIssue({ code: 'custom', message: `Rule "${rule.id}" reads a row of "${fieldId}", which is not a group` });
    }
  }
}
