// Request schemas for the build sheet draft save and submit endpoints: the body
// envelope, the cursor position and the module pins sent with a new draft.
import { z } from 'zod';
import type { ZodError } from 'zod';
import type { ModulePins } from '@/lib/flows/types';

export const positionSchema = z.object({
  section: z.string().min(1),
  step: z.number().int().min(0),
});

const pinsSchema = z
  .record(z.string(), z.number().int().positive())
  .refine((pins) => Object.keys(pins).length > 0, { message: 'Pins required' });

export const saveBodySchema = z.object({
  data: z.unknown(),
  position: positionSchema,
  pins: z.unknown().optional(),
});

// The pins when valid (non-empty, positive integers), otherwise null.
export function parsePins(raw: unknown): ModulePins | null {
  const result = pinsSchema.safeParse(raw);
  return result.success ? result.data : null;
}

// Maps each zod issue to a message, keyed by the first path segment.
export function issueDetails(error: ZodError, fallbackKey: string): Record<string, string> {
  const details: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.length > 0 ? String(issue.path[0]) : fallbackKey;
    details[key] ??= issue.message;
  }
  return details;
}
