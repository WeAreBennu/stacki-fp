import { describe, it, expect } from 'vitest';
import { requireRole } from '@/lib/auth/requireRole';
import type { APIContext } from 'astro';

function localsWith(user: APIContext['locals']['user']): APIContext['locals'] {
  return { user } as APIContext['locals'];
}

describe('requireRole', () => {
  it('rejects with 401 when locals.user is null', async () => {
    const result = requireRole(localsWith(null));

    expect(result).toBeInstanceOf(Response);
    const response = result as Response;
    expect(response.status).toBe(401);
    const body = await response.json();
    expect(body.error).toBe('Unauthorized');
  });

  it('returns the user when authenticated and no role restriction given', () => {
    const user = { id: 'u1', email: 'dev@qp.local', role: 'developer' as const, profileComplete: true, mustChangePassword: false };
    const result = requireRole(localsWith(user));

    expect(result).toEqual(user);
  });

  it('rejects with 403 when role is not in the allowed list', async () => {
    const user = { id: 'u1', email: 'client@qp.local', role: 'client' as const, profileComplete: true, mustChangePassword: false };
    const result = requireRole(localsWith(user), ['developer']);

    expect(result).toBeInstanceOf(Response);
    const response = result as Response;
    expect(response.status).toBe(403);
    const body = await response.json();
    expect(body.error).toMatch(/insufficient role/i);
  });

  it('returns the user when role is in the allowed list', () => {
    const user = { id: 'u1', email: 'dev@qp.local', role: 'developer' as const, profileComplete: true, mustChangePassword: false };
    const result = requireRole(localsWith(user), ['developer', 'admin']);

    expect(result).toEqual(user);
  });
});
