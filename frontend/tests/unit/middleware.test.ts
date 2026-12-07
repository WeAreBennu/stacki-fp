import { describe, it, expect, vi, beforeEach } from 'vitest';

const { resolveUser, routeAccess } = vi.hoisted(() => ({ resolveUser: vi.fn(), routeAccess: vi.fn() }));

vi.mock('astro:middleware', () => ({ defineMiddleware: (fn: unknown) => fn }));
vi.mock('@/lib/auth/resolveUser', () => ({ resolveUser }));
vi.mock('@/lib/auth/routeAccess', () => ({ routeAccess }));

import { onRequest } from '@/middleware';

const user = { id: 'u1', email: 'c@example.com', role: 'client', profileComplete: false };

function context(path: string) {
  return {
    request: new Request(`http://localhost${path}`),
    url: new URL(`http://localhost${path}`),
    cookies: { set: vi.fn() },
    locals: {} as { user?: unknown; accountInactive?: unknown; passwordBlocked?: unknown },
    redirect: vi.fn((to: string) => new Response(null, { status: 302, headers: { location: to } })),
  };
}

const run = (ctx: ReturnType<typeof context>, next: () => Promise<Response>) =>
  (onRequest as unknown as (c: unknown, n: unknown) => Promise<Response>)(ctx, next);

describe('middleware', () => {
  const next = vi.fn(async () => new Response('page'));
  beforeEach(() => vi.clearAllMocks());

  it('sets locals.user from the resolved session', async () => {
    resolveUser.mockResolvedValue({ user, accountInactive: false, passwordBlocked: false });
    routeAccess.mockReturnValue(null);
    const ctx = context('/forms');
    await run(ctx, next);
    expect(resolveUser).toHaveBeenCalledWith(ctx.request, ctx.cookies);
    expect(ctx.locals.user).toBe(user);
  });

  it('sets locals.accountInactive from the resolved session', async () => {
    resolveUser.mockResolvedValue({ user: null, accountInactive: true, passwordBlocked: false });
    routeAccess.mockReturnValue('/auth/login');
    const ctx = context('/forms');
    await run(ctx, next);
    expect(ctx.locals.accountInactive).toBe(true);
  });

  it('renders the page when the route is allowed', async () => {
    resolveUser.mockResolvedValue({ user, accountInactive: false, passwordBlocked: false });
    routeAccess.mockReturnValue(null);
    const response = await run(context('/auth/signup'), next);
    expect(routeAccess).toHaveBeenCalledWith('/auth/signup', user);
    expect(await response.text()).toBe('page');
  });

  it('redirects before rendering when the route is not allowed', async () => {
    resolveUser.mockResolvedValue({ user: null, accountInactive: false, passwordBlocked: false });
    routeAccess.mockReturnValue('/auth/login');
    const ctx = context('/auth/signup');
    const response = await run(ctx, next);
    expect(ctx.redirect).toHaveBeenCalledWith('/auth/login');
    expect(response.status).toBe(302);
    expect(next).not.toHaveBeenCalled();
  });

  it('sets locals.passwordBlocked from the resolved session', async () => {
    resolveUser.mockResolvedValue({ user: null, accountInactive: false, passwordBlocked: true });
    routeAccess.mockReturnValue('/auth/login');
    const ctx = context('/forms');
    await run(ctx, next);
    expect(ctx.locals.passwordBlocked).toBe(true);
  });

  it('sends a password-blocked client to the login page with the reason', async () => {
    resolveUser.mockResolvedValue({ user: null, accountInactive: false, passwordBlocked: true });
    routeAccess.mockReturnValue('/auth/login');
    const ctx = context('/forms');
    const response = await run(ctx, next);
    expect(ctx.redirect).toHaveBeenCalledWith('/auth/login?reason=password_not_allowed');
    expect(response.status).toBe(302);
    expect(next).not.toHaveBeenCalled();
  });

  it('lets a password-blocked visitor see pages that need no sign-in', async () => {
    resolveUser.mockResolvedValue({ user: null, accountInactive: false, passwordBlocked: true });
    routeAccess.mockReturnValue(null);
    const response = await run(context('/auth/login'), next);
    expect(await response.text()).toBe('page');
  });

  it('resolves no session user for the public API, so a cookie never authorizes it', async () => {
    const ctx = context('/api/v1/submissions');
    const response = await run(ctx, next);
    expect(resolveUser).not.toHaveBeenCalled();
    expect(routeAccess).not.toHaveBeenCalled();
    expect(ctx.locals).toEqual({ user: null, accountInactive: false, passwordBlocked: false });
    expect(await response.text()).toBe('page');
  });
});
