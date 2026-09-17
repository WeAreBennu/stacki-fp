// User management API endpoints (single user operations)
// Part of Milestone 2: Admin & Permissions

import type { APIRoute } from 'astro';
import { getUser, updateUser, deleteUser } from '@/lib/users/userService';
import { updateUserSchema, userIdSchema } from '@/lib/users/validation';
import { requireRole } from '@/lib/auth/requireRole';
import { ZodError } from 'zod';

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
        details: error.errors 
      }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    
    const message = error instanceof Error ? error.message : 'Unknown error';
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
};

export const PATCH: APIRoute = async ({ params, request, locals }) => {
  const authResult = requireRole(locals, ['admin', 'developer']);
  if (authResult instanceof Response) return authResult;

  try {
    // Validate user ID
    const validatedParams = userIdSchema.parse({ id: params.id });
    
    // Validate request body
    const body = await request.json();
    const validatedData = updateUserSchema.parse(body);

    const user = await updateUser(validatedParams.id, validatedData);

    return new Response(JSON.stringify(user), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error) {
    if (error instanceof ZodError) {
      return new Response(JSON.stringify({ 
        error: 'Validation failed',
        details: error.errors 
      }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    
    const message = error instanceof Error ? error.message : 'Unknown error';
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
};

export const DELETE: APIRoute = async ({ params, locals }) => {
  const authResult = requireRole(locals, ['admin', 'developer']);
  if (authResult instanceof Response) return authResult;

  try {
    // Validate user ID
    const validatedParams = userIdSchema.parse({ id: params.id });

    await deleteUser(validatedParams.id);

    return new Response(null, { status: 204 });
  } catch (error) {
    if (error instanceof ZodError) {
      return new Response(JSON.stringify({ 
        error: 'Invalid user ID',
        details: error.errors 
      }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    
    const message = error instanceof Error ? error.message : 'Unknown error';
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
};
