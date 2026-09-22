// Submissions API - Single submission operations
// Part of Issue #15 - Implement Admin Submission Management

import type { APIRoute } from 'astro';
import { getSubmission, updateSubmission, SubmissionConflictError } from '@/lib/submissions/submissionService';
import { submissionIdSchema, updateSubmissionSchema } from '@/lib/submissions/validation';
import { requireRole } from '@/lib/auth/requireRole';
import { ZodError } from 'zod';
import { safeApiErrorResponse } from '@/lib/errors/safeApiErrorResponse';

export const prerender = false;

export const GET: APIRoute = async ({ params, locals }) => {
  const authResult = requireRole(locals, ['admin', 'developer']);
  if (authResult instanceof Response) return authResult;

  try {
    // Validate submission ID
    const validatedParams = submissionIdSchema.parse({ id: params.id });

    const submission = await getSubmission(validatedParams.id);
    
    if (!submission) {
      return new Response(JSON.stringify({ error: 'Submission not found' }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    return new Response(JSON.stringify(submission), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error) {
    if (error instanceof ZodError) {
      return new Response(JSON.stringify({
        error: 'Invalid submission ID',
        details: error.errors,
      }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    return safeApiErrorResponse(error);
  }
};

export const PATCH: APIRoute = async ({ params, request, locals }) => {
  const authResult = requireRole(locals, ['admin', 'developer']);
  if (authResult instanceof Response) return authResult;

  try {
    // Validate submission ID
    const validatedParams = submissionIdSchema.parse({ id: params.id });

    // Validate request body
    const body = await request.json();
    const { edit_reason, expected_version, ...updateFields } = updateSubmissionSchema.parse(body);

    const submission = await updateSubmission(validatedParams.id, updateFields, {
      editedBy: authResult.id,
      editReason: edit_reason,
      expectedVersion: expected_version,
    });

    return new Response(JSON.stringify(submission), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error) {
    if (error instanceof ZodError) {
      return new Response(JSON.stringify({
        error: 'Validation failed',
        details: error.errors,
      }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    if (error instanceof SubmissionConflictError) {
      return new Response(
        JSON.stringify({ error: error.message, current: error.currentSubmission }),
        { status: 409, headers: { 'Content-Type': 'application/json' } }
      );
    }

    if (error instanceof Error && error.message === 'Submission not found') {
      return new Response(JSON.stringify({ error: error.message }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    return safeApiErrorResponse(error);
  }
};
