// GET /api/v1/submissions: list submissions for a QP system (API key only).
// See docs/api.md and /api/v1/openapi.json.

import { parseListQuery } from '@/lib/publicApi/listQuery';
import { listApiSubmissions } from '@/lib/publicApi/listApiSubmissions';
import { apiJson, invalidRequest } from '@/lib/publicApi/responses';
import { withApiKey } from '@/lib/publicApi/withApiKey';

export const prerender = false;

export const GET = withApiKey(async ({ url }, db) => {
  const query = parseListQuery(url.searchParams);
  if (!query.success) return invalidRequest(query.error);
  return apiJson(await listApiSubmissions(db, query.data));
});
