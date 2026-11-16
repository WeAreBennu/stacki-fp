// Guards form-builder writes. The builder edits only the build sheet's
// modules and its flow: admins edit modules, developers also reach the flow
// row, whose update and rollback are both refused by flowRowError (the flow
// is defined in code).
import type { APIContext } from 'astro';
import { requireRole, type AuthorizedUser } from '@/lib/auth/requireRole';
import { getFormSchema } from '@/lib/forms/formService';
import type { FormKind, FormSchema, FormStep } from '@/lib/forms/types';
import type { UserRole } from '@/lib/users/types';
import { BUILD_SHEET_FLOW } from '@/lib/flows/buildSheet';
import { checkFlowGuard, formatGuardViolations } from '@/lib/flows/flowGuard';

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

const EDITABLE_KINDS: Record<UserRole, readonly FormKind[]> = {
  client: [],
  admin: ['module'],
  developer: ['module', 'flow'],
};

// A row without a kind is an ordinary form (see toFormSchema).
export function canEditForm(role: UserRole, kind: FormKind = 'form'): boolean {
  return EDITABLE_KINDS[role].includes(kind);
}

export async function requireFormEditor(
  locals: APIContext['locals'],
  formId: string
): Promise<{ user: AuthorizedUser; schema: FormSchema } | Response> {
  const authResult = requireRole(locals, ['admin', 'developer']);
  if (authResult instanceof Response) return authResult;

  const schema = await getFormSchema(formId);
  if (!schema) return jsonResponse(404, { error: 'Form not found' });

  if (!canEditForm(authResult.role, schema.kind)) {
    return jsonResponse(403, { error: 'Forbidden: insufficient role' });
  }

  return { user: authResult, schema };
}

// The flow row is defined in code: an update or rollback would change the
// name and document fields the submit snapshot copies into new build sheets.
// Returns the 400 to send, or null for any other row.
export function flowRowError(schema: Pick<FormSchema, 'kind'>): Response | null {
  if (schema.kind !== 'flow') return null;
  return jsonResponse(400, { error: 'The build sheet flow is defined in code' });
}

// A module save must keep every field the build sheet flow reads. Returns a
// 400 listing the broken fields, or null when the save may go ahead.
export function flowGuardError(schema: FormSchema, steps: FormStep[]): Response | null {
  if (schema.kind !== 'module') return null;
  const violations = checkFlowGuard(BUILD_SHEET_FLOW, schema.slug, steps);
  if (violations.length === 0) return null;
  return jsonResponse(400, { error: formatGuardViolations(violations), violations });
}
