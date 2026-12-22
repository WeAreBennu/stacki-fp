// Zod schemas for the whole order envelope (FlowAnswers), checked before any
// section validation runs. Shape only: section rules live elsewhere. A draft
// may hold builds the customer has not named yet; an order may not.
import { z } from 'zod';
import { MAX_BUILDS } from '@/lib/flows/buildSheet';

const stepDataSchema = z.record(z.string(), z.record(z.string(), z.unknown()));
const buildIdSchema = z.string().regex(/^b_[a-z0-9]{10}$/);
const draftNameSchema = z.string().refine((s) => s.trim().length <= 60, {
  message: 'Use 60 characters or fewer',
});
const orderNameSchema = draftNameSchema.refine((s) => s.trim() !== '', {
  message: 'Enter a build name',
});

const buildSchema = (nameSchema: z.ZodType<string>) => z
  .object({
    id: buildIdSchema,
    type: z.enum(['standard', 'overmold', 'bgaFcCob']),
    name: nameSchema,
    dieArrival: z.enum(['waffle_pack', 'gel_pak', 'tape', 'wafer_prep']).nullable(),
    modules: z.record(z.string(), stepDataSchema),
  })
  .strict();

const buildListSchema = (nameSchema: z.ZodType<string>) => z
  .array(buildSchema(nameSchema))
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
      if (key !== '' && names.has(key)) {
        ctx.addIssue({
          code: 'custom',
          message: 'Another build already has this name',
          path: [i, 'name'],
        });
      }
      names.add(key);
    });
  });

const envelopeSchema = (nameSchema: z.ZodType<string>) => z
  .object({
    start: stepDataSchema,
    services: z.object({ waferPrep: z.boolean() }).strict(),
    furnished: stepDataSchema,
    waferPrep: stepDataSchema.nullable(),
    builds: buildListSchema(nameSchema),
    ending: stepDataSchema,
  })
  .strict();

export const flowDraftSchema = envelopeSchema(draftNameSchema);
export const flowAnswersSchema = envelopeSchema(orderNameSchema);
