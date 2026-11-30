// Company reads for pages and pickers, on the service-role client. The
// callers decide who may see what: the API routes and pages check the role.

import type { createServerClient } from '@/lib/db/supabase';
import type { User } from '@/lib/users/types';
import type { Company, CompanyOption } from './types';

type ServiceClient = ReturnType<typeof createServerClient>;

export async function listCompanies(supabase: ServiceClient): Promise<Company[]> {
  const { data, error } = await supabase.from('companies').select('*').order('name');
  if (error) throw new Error(`Failed to list companies: ${error.message}`);
  return data as Company[];
}

// The companies a picker offers: active ones only.
export async function activeCompanyOptions(supabase: ServiceClient): Promise<CompanyOption[]> {
  const { data, error } = await supabase.from('companies').select('id, name, is_active').eq('is_active', true).order('name');
  if (error) throw new Error(`Failed to list companies: ${error.message}`);
  return data as CompanyOption[];
}

export async function companyBySlug(supabase: ServiceClient, slug: string): Promise<Company | null> {
  const { data, error } = await supabase.from('companies').select('*').eq('slug', slug).maybeSingle();
  if (error) throw new Error(`Failed to get company: ${error.message}`);
  return data as Company | null;
}

// The company of a user, or null when they have none. The embed hint names
// the FK explicitly: companies.main_contact_id also references profiles
// (#199), so profiles<->companies has two relationships and PostgREST can't
// infer which one "company:companies(...)" means.
export async function userCompany(supabase: ServiceClient, userId: string): Promise<Company | null> {
  const { data, error } = await supabase
    .from('profiles')
    .select('company:companies!profiles_company_id_fkey(*)')
    .eq('id', userId)
    .maybeSingle();
  if (error) throw new Error(`Failed to get the user company: ${error.message}`);
  return ((data as { company: Company | null } | null)?.company) ?? null;
}

// Whether a user may be put in this company: it exists and is active.
export async function companyAssignable(supabase: ServiceClient, companyId: string): Promise<boolean> {
  const { data, error } = await supabase.from('companies').select('id').eq('id', companyId).eq('is_active', true).maybeSingle();
  if (error) throw new Error(`Failed to check company: ${error.message}`);
  return data !== null;
}

export type MainContact = Pick<User, 'id' | 'email' | 'first_name' | 'last_name' | 'is_active'>;

// The company's main contact (#199), or null when it has none.
export async function companyMainContact(supabase: ServiceClient, company: Pick<Company, 'main_contact_id'> | null): Promise<MainContact | null> {
  if (!company?.main_contact_id) return null;
  const { data, error } = await supabase
    .from('profiles')
    .select('id, email, first_name, last_name, is_active')
    .eq('id', company.main_contact_id)
    .maybeSingle();
  if (error) throw new Error(`Failed to get the main contact: ${error.message}`);
  return data as MainContact | null;
}
