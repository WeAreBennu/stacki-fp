// Query parameters of GET /api/v1/submissions: status (comma-separated),
// updated_since (ISO 8601 with offset), page and limit (at most 100).

import { z } from 'zod';
import { submissionStatusSchema } from '@/lib/submissions/validation';

export const MAX_LIMIT = 100;
export const DEFAULT_LIMIT = 50;

export const listQuerySchema = z.object({
  status: z.array(submissionStatusSchema).optional(),
  updated_since: z.iso.datetime({ offset: true }).optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(MAX_LIMIT).default(DEFAULT_LIMIT),
});

export type ListQuery = z.infer<typeof listQuerySchema>;

function csv(value: string | null): string[] | undefined {
  const items = (value ?? '').split(',').map((item) => item.trim()).filter(Boolean);
  return items.length ? items : undefined;
}

export function parseListQuery(params: URLSearchParams) {
  return listQuerySchema.safeParse({
    status: csv(params.get('status')),
    updated_since: params.get('updated_since') ?? undefined,
    page: params.get('page') ?? undefined,
    limit: params.get('limit') ?? undefined,
  });
}
