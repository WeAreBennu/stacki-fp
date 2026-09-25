// User types for admin & permissions system
// Part of Milestone 2: Admin & Permissions

export type UserRole = 'client' | 'admin' | 'developer';

export interface User {
  id: string;
  email: string;
  role: UserRole;
  company_name: string | null;
  first_name: string | null;
  last_name: string | null;
  job_title: string | null;
  is_active: boolean;
  us_person_verified: boolean;
  us_person_verified_by: string | null;
  us_person_verified_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface CreateUserInput {
  email: string;
  password: string;
  role: UserRole;
  company_name?: string;
}

export interface UpdateUserInput {
  email?: string;
  role?: UserRole;
  company_name?: string;
  is_active?: boolean;
}
