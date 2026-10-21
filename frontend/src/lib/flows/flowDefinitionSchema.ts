// Zod schema that checks a FlowDefinition before it is used.
import { z } from 'zod';

const moduleSlugSchema = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/);

// Layout keys become object keys in the answers, so "meta" is reserved.
const layoutKeySchema = z
  .string()
  .regex(/^[a-z][A-Za-z0-9]*$/)
  .refine((key) => key !== 'meta', { message: 'Layout key "meta" is reserved' });

const layoutEntrySchema = z.object({
  key: layoutKeySchema,
  module: moduleSlugSchema,
  showIf: z.any().optional(),
});

const layoutListSchema = z.array(layoutEntrySchema).superRefine((entries, ctx) => {
  const seen = new Set<string>();
  for (const entry of entries) {
    if (seen.has(entry.key)) {
      ctx.addIssue({ code: 'custom', message: `Duplicate layout key ${entry.key}` });
      return;
    }
    seen.add(entry.key);
  }
});

const guardedFieldSchema = z.object({
  module: moduleSlugSchema,
  stepId: z.string().min(1),
  fieldId: z.string().min(1),
  label: z.string().min(1),
  type: z.string().min(1),
  optionValues: z.array(z.string()).optional(),
});

export const flowDefinitionSchema = z.object({
  slug: z.literal('build-sheet'),
  version: z.number().int().positive(),
  start: moduleSlugSchema,
  furnished: moduleSlugSchema,
  waferPrep: moduleSlugSchema,
  ending: moduleSlugSchema,
  layouts: z.object({
    standard: layoutListSchema,
    overmold: layoutListSchema,
    bgaFcCob: layoutListSchema,
  }),
  guarded: z.array(guardedFieldSchema),
});
