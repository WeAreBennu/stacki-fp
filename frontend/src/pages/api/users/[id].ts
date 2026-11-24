// User management API endpoints (single user operations)
// Part of Milestone 2: Admin & Permissions

import type { APIRoute } from 'astro';
import { getUser, updateUser, deleteUser } from '@/lib/users/userService';
import { updateUserSchema, userIdSchema } from '@/lib/users/validation';
import { requireRole } from '@/lib/auth/requireRole';
import { ZodError } from 'zod';
import { safeApiErrorResponse } from '@/lib/errors/safeApiErrorResponse';
import { editUserResponse } from '@/lib/users/editUserResponse';
import { selfEditRefusal } from '@/lib/users/selfEditRefusal';

export const prerender = false;

export const GET: APIRoute = async ({ params, locals }) => {
  const authResult = requireRole(locals, ['admin', 'developer']);
  if (authResult instanceof Response) return authResult;

  try {
    // Validate user ID
    const validatedParams = userIdSchema.parse({ id: params.id });

    const user = await getUser(validatedParams.id);
    if (!user) {
      return new Response(JSON.stringify({ error: 'User not found' }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    return new Response(JSON.stringify(user), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error) {
    if (error instanceof ZodError) {
      return new Response(JSON.stringify({ 
        error: 'Invalid user ID',
        details: error.issues 
      }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    return safeApiErrorResponse(error);
  }
};

export const PATCH: APIRoute = async ({ params, request, locals }) => {
  const authResult = requireRole(locals, ['admin']);
  if (authResult instanceof Response) return authResult;

  try {
    // Validate user ID
    const validatedParams = userIdSchema.parse({ id: params.id });
    
    // Validate request body
    const body = await request.json();
    const validatedData = updateUserSchema.parse(body);

    const refusal = selfEditRefusal(authResult.id, validatedParams.id, validatedData);
    if (refusal) {
      return new Response(JSON.stringify({ error: refusal }), {
        status: 403,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    return editUserResponse(await updateUser(validatedParams.id, validatedData, authResult.id));
  } catch (error) {
    if (error instanceof ZodError) {
      return new Response(JSON.stringify({ 
        error: 'Validation failed',
        details: error.issues 
      }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    return safeApiErrorResponse(error);
  }
};

export const DELETE: APIRoute = async ({ params, locals }) => {
  const authResult = requireRole(locals, ['admin']);
  if (authResult instanceof Response) return authResult;

  try {
    // Validate user ID
    const validatedParams = userIdSchema.parse({ id: params.id });

    // Staff cannot remove their own account, which could lock everyone out.
    if (validatedParams.id === authResult.id) {
      return new Response(JSON.stringify({ error: "You can't delete your own account" }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    await deleteUser(validatedParams.id);

    return new Response(null, { status: 204 });
  } catch (error) {
    if (error instanceof ZodError) {
      return new Response(JSON.stringify({ 
        error: 'Invalid user ID',
        details: error.issues 
      }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    return safeApiErrorResponse(error);
  }
};
