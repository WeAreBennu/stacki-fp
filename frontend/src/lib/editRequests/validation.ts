// Zod validation schemas for client edit requests (issue #88).

import { z } from 'zod';

export const createEditRequestSchema = z.object({
  message: z.string().trim().min(1, 'Message is required').max(2000, 'Message must be less than 2000 characters'),
});

export const RESOLUTION_NOTE_MAX = 2000;

export const resolveEditRequestSchema = z.object({
  status: z.enum(['approved', 'declined']),
  resolution_note: z.string().max(RESOLUTION_NOTE_MAX, 'Note must be less than 2000 characters').optional(),
});

export type CreateEditRequestPayload = z.infer<typeof createEditRequestSchema>;
export type ResolveEditRequestPayload = z.infer<typeof resolveEditRequestSchema>;
