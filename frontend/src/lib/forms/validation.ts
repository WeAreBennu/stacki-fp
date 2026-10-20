// Zod validation schemas for the form builder API (create/update form schemas)

import { z } from 'zod';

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

const fieldConditionSchema = z.object({
  field: z.string().min(1),
  operator: comparisonOperatorSchema,
  value: z.any(),
});

const conditionGroupSchema: z.ZodType<{
  logic: 'AND' | 'OR';
  rules: Array<z.infer<typeof fieldConditionSchema> | any>;
}> = z.lazy(() =>
  z.object({
    logic: z.enum(['AND', 'OR']),
    rules: z.array(z.union([fieldConditionSchema, conditionGroupSchema])),
  })
);

const showIfSchema = z.union([z.array(fieldConditionSchema), conditionGroupSchema]);

const fieldValidationSchema = z.object({
  required: z.boolean().optional(),
  requiredMessage: z.string().optional(),
  min: z.number().optional(),
  minMessage: z.string().optional(),
  max: z.number().optional(),
  maxMessage: z.string().optional(),
  pattern: z.string().optional(),
  patternMessage: z.string().optional(),
  message: z.string().optional(),
  custom: z.string().optional(),
});

const selectOptionSchema = z.object({
  label: z.string().min(1),
  value: z.string().min(1),
});

const unitOptionSchema = z.object({
  label: z.string().min(1),
  value: z.string().min(1),
  conversionFactor: z.number().optional(),
});

const formFieldSchema = z.object({
  id: z.string().min(1),
  type: fieldTypeSchema,
  label: z.string().min(1),
  placeholder: z.string().optional(),
  helpText: z.string().optional(),
  defaultValue: z.any().optional(),
  confidential: z.boolean().optional(),
  validation: fieldValidationSchema.optional(),
  showIf: showIfSchema.optional(),
  options: z.array(selectOptionSchema).optional(),
  units: z.array(unitOptionSchema).optional(),
  accept: z.string().optional(),
  multiple: z.boolean().optional(),
  calculate: z
    .object({
      formula: z.string().min(1),
      dependencies: z.array(z.string()),
    })
    .optional(),
});

const formStepSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  description: z.string().optional(),
  showIf: showIfSchema.optional(),
  fields: z.array(formFieldSchema),
});

// Field ids are unique within a form (across all steps); other forms may
// reuse the same ids freely.
const stepsSchema = z
  .array(formStepSchema)
  .min(1, 'At least one step is required')
  .superRefine((steps, ctx) => {
    const seen = new Set<string>();
    for (const field of steps.flatMap((step) => step.fields)) {
      if (seen.has(field.id)) {
        ctx.addIssue({ code: 'custom', message: `Field ID "${field.id}" is used more than once in this form` });
        return;
      }
      seen.add(field.id);
    }
  });

export const createFormSchemaInput = z.object({
  name: z.string().min(1, 'Name is required').max(255),
  description: z.string().max(2000).optional(),
  version: z.number().int().positive().optional(),
  steps: stepsSchema,
});

export const updateFormSchemaInput = z.object({
  name: z.string().min(1, 'Name is required').max(255),
  description: z.string().max(2000).optional(),
  version: z.number().int().positive().optional(),
  steps: stepsSchema,
  edit_reason: z.string().max(500).optional(),
});

export const rollbackFormSchemaInput = z.object({
  revision: z.number().int().positive(),
  edit_reason: z.string().max(500).optional(),
});

export const grantFormAccessInput = z.object({
  user_id: z.string().min(1, 'user_id is required'),
});

export type CreateFormSchemaInput = z.infer<typeof createFormSchemaInput>;
export type UpdateFormSchemaInput = z.infer<typeof updateFormSchemaInput>;
export type GrantFormAccessInput = z.infer<typeof grantFormAccessInput>;
