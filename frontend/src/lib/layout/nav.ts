// What the app header shows for a signed-in user: the main nav links for
// their role, which one is current, and how their role reads.

import { homeFor, MY_ACCOUNT, needsAccountStep, type RouteUser } from '@/lib/auth/routeAccess';
import type { UserRole } from '@/lib/users/types';

export interface NavLink {
  href: string;
  label: string;
}

const CLIENT_LINKS: NavLink[] = [
  { href: '/forms', label: 'Build sheet' },
  { href: '/submissions', label: 'Submissions' },
];

// Admins open the form list too: it is where Assign Access and module
// editing live (routeAccess keeps creating and editing forms developer-only).
// Users, Companies, Analytics and API keys are admin-only.
const ADMIN_LINKS: NavLink[] = [
  { href: '/admin', label: 'Dashboard' },
  { href: '/admin/submissions', label: 'Submissions' },
  { href: '/admin/analytics', label: 'Analytics' },
  { href: '/forms', label: 'Build sheet' },
  { href: '/admin/users', label: 'Users' },
  { href: '/admin/companies', label: 'Companies' },
  { href: '/admin/audit', label: 'Audit log' },
  { href: '/admin/api-keys', label: 'API keys' },
  { href: '/dev/forms', label: 'Forms' },
];
const ADMIN_ONLY = ['/admin/analytics', '/admin/users', '/admin/companies', '/admin/api-keys'];
const DEVELOPER_LINKS: NavLink[] = ADMIN_LINKS.filter((link) => !ADMIN_ONLY.includes(link.href));

export const ROLE_LABELS: Record<UserRole, string> = {
  client: 'Client',
  admin: 'Admin',
  developer: 'Developer',
};

// Someone who must finish the account page first (a new client, or anyone
// whose password an admin set) can only reach it, so they get no links to
// pages that would bounce them back.
export function navFor(user: RouteUser): NavLink[] {
  if (user.mustChangePassword) return [];
  if (user.role === 'client') return user.profileComplete ? CLIENT_LINKS : [];
  return user.role === 'admin' ? ADMIN_LINKS : DEVELOPER_LINKS;
}

const ACCOUNT_LINK: NavLink = { href: MY_ACCOUNT, label: 'My account' };

// Every role gets My account once the account step is done; before that,
// the account step itself is the only page they can open.
export function accountLinkFor(user: RouteUser): NavLink | null {
  return needsAccountStep(user) ? null : ACCOUNT_LINK;
}

// The header logo opens the dashboard for staff. Clients have no dashboard,
// so theirs opens the page they land on after signing in.
export function logoHref(user: RouteUser | null): string {
  if (!user) return '/';
  return user.role === 'client' || needsAccountStep(user) ? homeFor(user) : '/admin';
}

// "/admin" is current only on the dashboard itself; every other link also
// covers the pages under it (e.g. /dev/forms/<slug>/edit is under Forms).
export function isCurrent(href: string, pathname: string): boolean {
  const path = pathname.replace(/\/+$/, '') || '/';
  if (href === '/admin') return path === '/admin';
  return path === href || path.startsWith(`${href}/`);
}
