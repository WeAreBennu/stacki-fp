// The storage a company change needs, passed in so the rules in
// createCompany, editCompany and removeCompany stay free of I/O. The
// Supabase implementation is ./supabaseCompanyStore.ts.

import type { Company } from './types';
import type { CreateCompanyInput, UpdateCompanyInput } from './validation';

export type CompanyWrite = { ok: true; company: Company } | { ok: false; code: string; message: string };

// Who uses a company: its users, and the submissions those users made.
export interface CompanyUsage {
  users: number;
  submissions: number;
}

export interface CompanyAuditEntry {
  actorId: string;
  action: 'INSERT' | 'UPDATE' | 'DELETE';
  companyId: string;
  old: Record<string, unknown> | null;
  new: Record<string, unknown> | null;
}

export interface CompanyStore {
  find: (id: string) => Promise<Company | null>;
  slugTaken: (slug: string) => Promise<boolean>;
  insert: (row: CreateCompanyInput & { slug: string }) => Promise<CompanyWrite>;
  update: (id: string, changes: UpdateCompanyInput) => Promise<CompanyWrite>;
  remove: (id: string) => Promise<{ ok: true } | { ok: false; code: string; message: string }>;
  usage: (id: string) => Promise<CompanyUsage>;
  audit: (entry: CompanyAuditEntry) => Promise<void>;
}

// Postgres error codes the rules turn into answers.
export const UNIQUE_VIOLATION = '23505';
export const FOREIGN_KEY_VIOLATION = '23503';
