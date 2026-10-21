// Build sheet flow API - load the flow with the signed-in user's draft

import type { APIRoute } from 'astro';
import { requireRole } from '@/lib/auth/requireRole';
import { loadFlowResponse } from '@/lib/flows/flowResponses';

export const prerender = false;

export const GET: APIRoute = async ({ locals }) => {
  const authResult = requireRole(locals);
  if (authResult instanceof Response) return authResult;

  return loadFlowResponse(authResult);
};
