// Zod validation schemas for the form builder API (create/update form schemas)

import { z } from 'zod';
import { checkGroupRefs, checkSumTargets } from './groupSchemaRefs';
import { checkUnitRefs } from './unitSchemaRefs';
import { parseFormula } from './formula';
import { checkRuleAnchors, rulesSchema } from './ruleSchema';
import { brokenReferences, describeReferences } from './fieldReferences';
import type { FormStep } from './types';

const fieldTypeSchema = z.enum([
  'text',
  'number',
  'email',
  'tel',
  'date',
  'select',
  'radio',
  'checkbox',
  'textarea',
  'file',
  'unit',
  'group',
  'info',
  'pin1_orientation',
]);

const comparisonOperatorSchema = z.enum([
  'eq',
  'neq',
  'gt',
  'gte',
  'lt',
  'lte',
  'in',
  'contains',
  'regex',
]);

// Strict, so a malformed group rule (which carries "aggregate") cannot be
// accepted as a plain rule with the aggregate silently dropped.
const fieldConditionSchema = z
  .object({
    field: z.string().min(1),
    operator: comparisonOperatorSchema,
    value: z.any(),
  })
  .strict();

// Group aggregate rule: checked before the plain rule, because zod objects
// strip unknown keys and a plain rule would otherwise swallow "aggregate".
const groupAggregateSchema = z.union([
  z.object({ kind: z.enum(['anyRow', 'allRows', 'sumOf']), child: z.string().min(1) }),
]);

const groupConditionSchema = z.object({
  field: z.string().min(1),
  aggregate: groupAggregateSchema,
  operator: comparisonOperatorSchema,
  value: z.any(),
});

const conditionGroupSchema: z.ZodType<{
  logic: 'AND' | 'OR';
  rules: Array<z.infer<typeof fieldConditionSchema> | any>;
}> = z.lazy(() =>
  z.object({
    logic: z.enum(['AND', 'OR']),
    rules: z.array(z.union([groupConditionSchema, fieldConditionSchema, conditionGroupSchema])),
  })
);

const showIfSchema = z.union([z.array(z.union([groupConditionSchema, fieldConditionSchema])), conditionGroupSchema]);

const groupRowRuleSchema = z.object({
  aggregate: z.object({ kind: z.enum(['anyRow', 'allRows']), child: z.string().min(1) }).strict(),
  operator: comparisonOperatorSchema,
  value: z.any(),
  message: z.string().optional(),
});

const fieldValidationSchema = z.object({
  sumOf: z.object({ child: z.string().min(1), equalsField: z.string().min(1) }).optional(),
  rows: z.array(groupRowRuleSchema).optional(),
  required: z.boolean().optional(),
  requiredMessage: z.string().optional(),
  min: z.number().optional(),
  minUnit: z.string().min(1).optional(),
  minMessage: z.string().optional(),
  max: z.number().optional(),
  maxUnit: z.string().min(1).optional(),
  maxMessage: z.string().optional(),
  integer: z.boolean().optional(),
  pattern: z.string().optional(),
  patternMessage: z.string().optional(),
  message: z.string().optional(),
  custom: z.string().optional(),
});

const selectOptionSchema = z.object({
  label: z.string().min(1),
  value: z.string().min(1),
  showIf: showIfSchema.optional(),
  whenUnavailable: z.enum(['hide', 'disable']).optional(),
  unavailableMessage: z.string().min(1).optional(),
});

const unitOptionSchema = z.object({
  label: z.string().min(1),
  value: z.string().min(1),
  conversionFactor: z.number().optional(),
});

// Help images are data URLs saved with the module (#122), so the schema
// carries them with its version. Raster or SVG images only, kept small.
export const HELP_IMAGE_MAX_CHARS = 700_000;
const helpImageSchema = z
  .object({
    src: z
      .string()
      .max(HELP_IMAGE_MAX_CHARS, 'The image is too large (at most about 500 KB)')
      .regex(/^data:image\/(png|jpeg|webp|gif|svg\+xml);base64,[A-Za-z0-9+/=]+$/, 'The image must be a PNG, JPEG, WebP, GIF or SVG file'),
    alt: z.string().trim().min(1, 'Describe the image for screen reader users (alt text)'),
  })
  .strict();

const fieldHelpSchema = z
  .object({ text: z.string().max(4000).optional(), image: helpImageSchema.optional() })
  .strict();

const rowToggleSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  childId: z.string().min(1),
  mode: z.enum(['shared', 'waive']),
});

// A formula that does not parse would leave the field blank for every
// customer, so it is refused when the schema is saved.
function checkFormula(formula: string, ctx: z.RefinementCtx) {
  try {
    parseFormula(formula);
  } catch (error) {
    ctx.addIssue({
      code: 'custom',
      message: `Invalid formula: ${(error as Error).message}`,
      path: ['calculate', 'formula'],
    });
  }
}

// Group children are fields too, but a group cannot be nested in a group.
// The explicit type breaks the self-reference so zod can infer formFieldSchema.
const childFieldSchema: z.ZodType<any> = z.lazy(() =>
  formFieldSchema
    .refine((field) => field.type !== 'group', {
      message: 'Groups cannot be nested inside a group',
    })
    .refine((field) => field.type !== 'info' && !field.allowUnsure, {
      message: 'A group child cannot be an info block or offer "not sure"',
    })
    .refine((field) => !field.internal, {
      message: 'A group child cannot be internal; mark the group internal instead',
    })
    .refine((field) => !(field.options ?? []).some((option: { showIf?: unknown }) => option.showIf), {
      message: 'Options of a group child cannot have conditions',
    })
);

const formFieldSchema = z
  .object({
  id: z.string().min(1),
  type: fieldTypeSchema,
  label: z.string().min(1),
  disabled: z.boolean().optional(),
  placeholder: z.string().optional(),
  helpText: z.string().optional(),
  help: fieldHelpSchema.optional(),
  allowUnsure: z.boolean().optional(),
  defaultValue: z.any().optional(),
  validation: fieldValidationSchema.optional(),
  showIf: showIfSchema.optional(),
  options: z.array(selectOptionSchema).optional(),
  units: z.array(unitOptionSchema).optional(),
  ownUnit: z.boolean().optional(),
  accept: z.string().optional(),
  multiple: z.boolean().optional(),
  calculate: z
    .object({
      formula: z.string().min(1),
      dependencies: z.array(z.string()),
      unit: z.string().min(1).optional(),
    })
    .optional(),
  children: z.array(childFieldSchema).optional(),
  linkedTo: z
    .object({ ref: z.string().min(1), source: z.string().min(1), when: showIfSchema.optional(), unit: z.string().min(1).optional() })
    .strict()
    .optional(),
  minRows: z.number().int().min(0).optional(),
  maxRows: z.number().int().min(1).max(25).optional(),
  rowToggles: z.array(rowToggleSchema).optional(),
  internal: z.boolean().optional(),
  })
  .superRefine((field, ctx) => {
    if (field.calculate) checkFormula(field.calculate.formula, ctx);
    if (field.type === 'unit') checkUnitRefs(field, ctx);
    if (field.type !== 'group') return;
    if (!field.children || field.children.length === 0) {
      ctx.addIssue({ code: 'custom', message: 'A group needs at least one child field' });
    }
    if (field.minRows !== undefined && field.maxRows !== undefined && field.minRows > field.maxRows) {
      ctx.addIssue({ code: 'custom', message: 'minRows cannot be greater than maxRows' });
    }
    checkGroupRefs(field, ctx);
  });

const formStepSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  description: z.string().optional(),
  disabled: z.boolean().optional(),
  help: fieldHelpSchema.optional(),
  showIf: showIfSchema.optional(),
  fields: z.array(formFieldSchema),
  rules: rulesSchema(showIfSchema).optional(),
  internal: z.boolean().optional(),
}).superRefine((step, ctx) => {
  checkSumTargets(step, ctx);
  checkRuleAnchors(step, ctx);
});

// Field ids are unique within a form (across all steps); other forms may
// reuse the same ids freely.
const stepsSchema = z
  .array(formStepSchema)
  .min(1, 'At least one step is required')
  .superRefine((steps, ctx) => {
    // A condition, calculation, link, rule or sum check that reads a field
    // this form no longer has would silently stop working (#123).
    const broken = brokenReferences(steps as FormStep[]);
    if (broken.length > 0) {
      ctx.addIssue({ code: 'custom', message: `Broken references: ${describeReferences(broken)}` });
    }
    const seen = new Set<string>();
    for (const field of steps.flatMap((step) => step.fields)) {
      if (seen.has(field.id)) {
        ctx.addIssue({ code: 'custom', message: `Field ID "${field.id}" is used more than once in this form` });
        return;
      }
      seen.add(field.id);
    }
  });

const documentNumberSchema = z
  .string()
  .trim()
  .min(1, 'Document number cannot be empty')
  .max(50, 'Document number cannot exceed 50 characters')
  .optional();

const documentRevisionSchema = z
  .string()
  .trim()
  .min(1, 'Revision cannot be empty')
  .max(10, 'Revision cannot exceed 10 characters')
  .optional();

const noRevisionWithoutDocumentNumber = (data: { documentNumber?: string; documentRevision?: string }, ctx: z.RefinementCtx) => {
  if (data.documentRevision && !data.documentNumber) {
    ctx.addIssue({
      code: 'custom',
      message: 'Revision cannot be set without a document number',
      path: ['documentRevision'],
    });
  }
};

export const createFormSchemaInput = z
  .object({
    name: z.string().min(1, 'Name is required').max(255),
    description: z.string().max(2000).optional(),
    documentNumber: documentNumberSchema,
    documentRevision: documentRevisionSchema,
    version: z.number().int().positive().optional(),
    steps: stepsSchema,
    kind: z.enum(['form', 'module']).optional(),
  })
  .superRefine(noRevisionWithoutDocumentNumber);

export const updateFormSchemaInput = z
  .object({
    name: z.string().min(1, 'Name is required').max(255),
    description: z.string().max(2000).optional(),
    documentNumber: documentNumberSchema,
    documentRevision: documentRevisionSchema,
    version: z.number().int().positive().optional(),
    steps: stepsSchema,
    edit_reason: z.string().max(500).optional(),
  })
  .superRefine(noRevisionWithoutDocumentNumber);

export const rollbackFormSchemaInput = z.object({
  revision: z.number().int().positive(),
  edit_reason: z.string().max(500).optional(),
});

export type CreateFormSchemaInput = z.infer<typeof createFormSchemaInput>;
export type UpdateFormSchemaInput = z.infer<typeof updateFormSchemaInput>;
