// Server-side page guard rules, applied by src/middleware.ts before a page
// renders. Returns the path to redirect to, or null to allow the request.
// API routes are not covered here: they return 401/403 via requireRole().

import type { UserRole } from '@/lib/users/types';

export interface RouteUser {
  role: UserRole;
  profileComplete: boolean;
}

const LOGIN = '/auth/login';
const ACCOUNT = '/auth/signup';
const STAFF: UserRole[] = ['admin', 'developer'];

export function homeFor(user: RouteUser): string {
  if (user.role !== 'client') return '/admin/users';
  return user.profileComplete ? '/forms' : ACCOUNT;
}

const under = (path: string, prefix: string) => path === prefix || path.startsWith(`${prefix}/`);

function allowRoles(user: RouteUser | null, roles: UserRole[]): string | null {
  if (!user) return LOGIN;
  return roles.includes(user.role) ? null : homeFor(user);
}

export function routeAccess(path: string, user: RouteUser | null): string | null {
  if (under(path, '/api')) return null;

  if (under(path, ACCOUNT)) {
    if (!user) return LOGIN;
    return user.role === 'client' && !user.profileComplete ? null : homeFor(user);
  }

  if (under(path, '/forms') || under(path, '/submissions')) {
    if (!user) return LOGIN;
    return user.role === 'client' && !user.profileComplete ? ACCOUNT : null;
  }

  if (under(path, '/admin')) return allowRoles(user, STAFF);

  if (under(path, '/dev')) {
    const isList = path.replace(/\/+$/, '') === '/dev/forms';
    // The edit page is staff-wide (admins edit modules); creating a form is developer-only.
    const isEdit = /^\/dev\/forms\/[^/]+\/edit\/?$/.test(path);
    return allowRoles(user, isList || isEdit ? STAFF : ['developer']);
  }

  return null;
}
