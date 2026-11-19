// GET / PUT /api/profile/contact: the signed-in user's own contact details
// (#125): their phone and a secondary (proxy) contact. Any role may call it,
// but it only reads or writes the caller's own row, and every change is
// audited (src/lib/users/ownContact.ts). Used by My account and by the build
// sheet's "save these changes to my account".

import type { APIRoute } from 'astro';
import { requireRole } from '@/lib/auth/requireRole';
import { createServerClient } from '@/lib/db/supabase';
import { createAuditLogEntry } from '@/lib/audit/auditService';
import { ownContactGetResponse, ownContactPutResponse } from '@/lib/users/ownContactResponses';

export const prerender = false;

const deps = () => ({ db: createServerClient(), audit: createAuditLogEntry });

export const GET: APIRoute = async ({ locals }) => {
  const user = requireRole(locals);
  if (user instanceof Response) return user;
  return ownContactGetResponse(deps(), user.id);
};

export const PUT: APIRoute = async ({ locals, request }) => {
  const user = requireRole(locals);
  if (user instanceof Response) return user;
  return ownContactPutResponse(deps(), user.id, await request.json().catch(() => undefined));
};
