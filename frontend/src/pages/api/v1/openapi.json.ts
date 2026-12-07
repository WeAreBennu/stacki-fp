// GET /api/v1/openapi.json: the OpenAPI 3.1 description of the public API.
// Public: it describes the contract, it holds no data.

import type { APIRoute } from 'astro';
import { openApiDocument } from '@/lib/publicApi/openapi/document';

export const prerender = false;

export const GET: APIRoute = () =>
  new Response(JSON.stringify(openApiDocument), { status: 200, headers: { 'Content-Type': 'application/json' } });
