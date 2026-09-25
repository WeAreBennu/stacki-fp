// Upload to a confidential (ITAR controlled) file field. The file is
// encrypted here before it reaches storage; ordinary file fields upload
// straight from the browser instead (lib/storage/buildSheetUploads.ts).

import type { APIRoute } from 'astro';
import { getFormSchema } from '@/lib/forms/formService';
import { ensureFormAccess } from '@/lib/forms/permissionsService';
import { requireRole } from '@/lib/auth/requireRole';
import { MAX_CONFIDENTIAL_FILE_BYTES, storeConfidentialFile } from '@/lib/confidential/confidentialFiles';
import { safeApiErrorResponse } from '@/lib/errors/safeApiErrorResponse';

export const prerender = false;

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

export const POST: APIRoute = async ({ params, url, request, locals }) => {
  const authResult = requireRole(locals);
  if (authResult instanceof Response) return authResult;

  try {
    const formId = params.id;
    const fieldId = url.searchParams.get('field');
    if (!formId || !fieldId) return json({ error: 'Form and field are required' }, 400);

    const schema = await getFormSchema(formId);
    if (!schema) return json({ error: 'Form not found' }, 404);

    const accessCheck = await ensureFormAccess(formId, authResult);
    if (accessCheck) return accessCheck;

    const field = schema.steps.flatMap((step) => step.fields).find((f) => f.id === fieldId);
    if (!field || field.type !== 'file' || !field.confidential) {
      return json({ error: 'Not a confidential file field' }, 400);
    }

    const file = (await request.formData().catch(() => null))?.get('file');
    if (!(file instanceof File) || file.size === 0) return json({ error: 'A file is required' }, 400);
    if (file.size > MAX_CONFIDENTIAL_FILE_BYTES) return json({ error: 'File must be 25 MB or smaller' }, 413);

    return json(await storeConfidentialFile(authResult.id, formId, fieldId, file));
  } catch (error) {
    return safeApiErrorResponse(error);
  }
};
