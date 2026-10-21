// Zod schema for the whole order envelope (FlowAnswers). Checked on every submit,
// before any section validation runs. Shape only: section rules live elsewhere.
import { z } from 'zod';
import { MAX_BUILDS } from '@/lib/flows/buildSheet';

const stepDataSchema = z.record(z.string(), z.record(z.string(), z.unknown()));
const buildIdSchema = z.string().regex(/^b_[a-z0-9]{10}$/);
const buildNameSchema = z
  .string()
  .refine((s) => s.trim().length >= 1 && s.trim().length <= 60, {
    message: 'Enter a build name',
  });

const buildSchema = z
  .object({
    id: buildIdSchema,
    type: z.enum(['standard', 'overmold', 'bgaFcCob']),
    name: buildNameSchema,
    dieArrival: z.enum(['waffle_pack', 'gel_pak', 'tape', 'wafer_prep']).nullable(),
    modules: z.record(z.string(), stepDataSchema),
  })
  .strict();

const buildListSchema = z
  .array(buildSchema)
  .max(MAX_BUILDS)
  .superRefine((builds, ctx) => {
    const ids = new Set<string>();
    const names = new Set<string>();
    builds.forEach((build, i) => {
      if (ids.has(build.id)) {
        ctx.addIssue({
          code: 'custom',
          message: 'Duplicate build id',
          path: [i, 'id'],
        });
      }
      ids.add(build.id);
      const key = build.name.trim().toLowerCase();
      if (names.has(key)) {
        ctx.addIssue({
          code: 'custom',
          message: 'Another build already has this name',
          path: [i, 'name'],
        });
      }
      names.add(key);
    });
  });

export const flowAnswersSchema = z
  .object({
    start: stepDataSchema,
    services: z.object({ waferPrep: z.boolean() }).strict(),
    furnished: stepDataSchema,
    waferPrep: stepDataSchema.nullable(),
    builds: buildListSchema,
    ending: stepDataSchema,
  })
  .strict();
