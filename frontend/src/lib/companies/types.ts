// A client company (#198) as the app reads it from the companies table.

import type { CompanyTextColumn } from './limits';

// Every text column but the name may be empty (NULL).
export type CompanyDetails = { name: string } & Record<Exclude<CompanyTextColumn, 'name'>, string | null>;

export interface Company extends CompanyDetails {
  id: string;
  // URL slug: /admin/companies/<slug>. Set at creation, kept on rename.
  slug: string;
  is_active: boolean;
  // The main contact (#199): one of the company's users, or null.
  main_contact_id: string | null;
  created_at: string;
  updated_at: string;
}

// What a company picker needs.
export type CompanyOption = Pick<Company, 'id' | 'name' | 'is_active'>;

// A user's company as embedded in a profile read.
export type CompanyRef = Pick<Company, 'id' | 'name' | 'slug' | 'is_active'>;
