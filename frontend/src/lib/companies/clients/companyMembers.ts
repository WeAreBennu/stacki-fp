// A company's users with their last sign-in, on the service-role client
// (company_members() reads auth.users and is granted to nobody else). The
// API route checks the caller is an admin first.

import type { createServerClient } from '@/lib/db/supabase';
import type { CompanyMember } from './types';

type ServiceClient = ReturnType<typeof createServerClient>;

export async function companyMembers(supabase: ServiceClient, companyId: string): Promise<CompanyMember[]> {
  const { data, error } = await supabase.rpc('company_members', { target_company: companyId });
  if (error) throw new Error(`Failed to list the company users: ${error.message}`);
  return data as CompanyMember[];
}
