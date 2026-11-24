// User types for admin & permissions system
// Part of Milestone 2: Admin & Permissions

import type { CompanyRef } from '@/lib/companies/types';

export type UserRole = 'client' | 'admin' | 'developer';

// QP staff roles. Only staff sign in with a password; clients use the email link.
export const STAFF_ROLES: UserRole[] = ['admin', 'developer'];

export function isStaffRole(role: UserRole): boolean {
  return STAFF_ROLES.includes(role);
}

export interface User {
  id: string;
  email: string;
  role: UserRole;
  // The user's company (#198): required for clients, optional for staff.
  company_id: string | null;
  // The company itself, when the read joined it (the user list does).
  company?: CompanyRef | null;
  first_name: string | null;
  last_name: string | null;
  job_title: string | null;
  is_active: boolean;
  // Set when an admin sets or resets the password; cleared when the user
  // chooses their own.
  must_change_password: boolean;
  created_at: string;
  updated_at: string;
}

export interface CreateUserInput {
  email: string;
  // Staff only: required for admin/developer, never set for a client.
  password?: string;
  role: UserRole;
  company_id?: string;
}

// What an admin may change on a user (PATCH /api/users/[id]). A null text
// field clears it; a field left out keeps its value.
export interface UpdateUserInput {
  email?: string;
  role?: UserRole;
  first_name?: string | null;
  last_name?: string | null;
  job_title?: string | null;
  company_id?: string | null;
  is_active?: boolean;
}

export type EditableUserField = keyof UpdateUserInput;
