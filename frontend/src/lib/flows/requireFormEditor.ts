// Guards form-builder writes: staff may edit a form, and an admin may only
// edit a module. Developers may edit any row (the flow row is refused later).
import type { APIContext } from 'astro';
import { requireRole, type AuthorizedUser } from '@/lib/auth/requireRole';
import { getFormSchema } from '@/lib/forms/formService';
import type { FormSchema, FormStep } from '@/lib/forms/types';
import { BUILD_SHEET_FLOW } from '@/lib/flows/buildSheet';
import { checkFlowGuard, formatGuardViolations } from '@/lib/flows/flowGuard';

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

export async function requireFormEditor(
  locals: APIContext['locals'],
  formId: string
): Promise<{ user: AuthorizedUser; schema: FormSchema } | Response> {
  const authResult = requireRole(locals, ['admin', 'developer']);
  if (authResult instanceof Response) return authResult;

  const schema = await getFormSchema(formId);
  if (!schema) return jsonResponse(404, { error: 'Form not found' });

  if (authResult.role === 'admin' && schema.kind !== 'module') {
    return jsonResponse(403, { error: 'Forbidden: insufficient role' });
  }

  return { user: authResult, schema };
}

// A module save must keep every field the build sheet flow reads. Returns a
// 400 listing the broken fields, or null when the save may go ahead.
export function flowGuardError(schema: FormSchema, steps: FormStep[]): Response | null {
  if (schema.kind !== 'module') return null;
  const violations = checkFlowGuard(BUILD_SHEET_FLOW, schema.slug, steps);
  if (violations.length === 0) return null;
  return jsonResponse(400, { error: formatGuardViolations(violations), violations });
}
