// Server-side page guard rules, applied by src/middleware.ts before a page
// renders. Returns the path to redirect to, or null to allow the request.
// API routes are not covered here: they return 401/403 via requireRole().

import { STAFF_ROLES, type UserRole } from '@/lib/users/types';

export interface RouteUser {
  role: UserRole;
  profileComplete: boolean;
  // An admin set their password: they must choose their own first.
  mustChangePassword: boolean;
}

const LOGIN = '/auth/login';
const ACCOUNT = '/auth/signup';
const STAFF = STAFF_ROLES;

// The account page (/auth/signup) is a step someone must finish before
// anything else: a new client's details, or a password an admin set.
function needsAccountStep(user: RouteUser): boolean {
  return user.mustChangePassword || (user.role === 'client' && !user.profileComplete);
}

export function homeFor(user: RouteUser): string {
  if (needsAccountStep(user)) return ACCOUNT;
  return user.role === 'client' ? '/forms' : '/admin/users';
}

const under = (path: string, prefix: string) => path === prefix || path.startsWith(`${prefix}/`);

function allowRoles(user: RouteUser, roles: UserRole[]): string | null {
  return roles.includes(user.role) ? null : homeFor(user);
}

// Rules for a page that needs a signed-in user who finished the account step.
function guardedPage(path: string, user: RouteUser): string | null {
  if (under(path, '/forms')) return null;
  if (under(path, '/admin')) return allowRoles(user, STAFF);

  const isList = path.replace(/\/+$/, '') === '/dev/forms';
  // The list and edit pages are staff-wide (admins edit modules); anything else under /dev is developer-only.
  const isEdit = /^\/dev\/forms\/[^/]+\/edit\/?$/.test(path);
  return allowRoles(user, isList || isEdit ? STAFF : ['developer']);
}

const isGuarded = (path: string) => ['/forms', '/admin', '/dev'].some((prefix) => under(path, prefix));

export function routeAccess(path: string, user: RouteUser | null): string | null {
  if (under(path, '/api')) return null;

  if (under(path, ACCOUNT)) {
    if (!user) return LOGIN;
    return needsAccountStep(user) ? null : homeFor(user);
  }

  if (!isGuarded(path)) return null;
  if (!user) return LOGIN;
  if (needsAccountStep(user)) return ACCOUNT;
  return guardedPage(path, user);
}
