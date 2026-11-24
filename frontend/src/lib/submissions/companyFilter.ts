// The admin submissions list filtered by company (#199): the page URL names
// the company by its slug (?company=<slug>, never an id), and the list keeps
// the submissions made for it (build_sheets.company_id), whoever made them
// and wherever they work now.

import type { createServerClient } from '@/lib/db/supabase';
import type { Company } from '@/lib/companies/types';

type ServiceClient = ReturnType<typeof createServerClient>;

export type CompanyFilter = Pick<Company, 'id' | 'name' | 'slug'>;

// The company a slug names, or null when there is none.
export async function companyFilterOf(supabase: ServiceClient, slug: string): Promise<CompanyFilter | null> {
  const { data, error } = await supabase.from('companies').select('id, name, slug').eq('slug', slug).maybeSingle();
  if (error) throw new Error(`Failed to get company: ${error.message}`);
  return data as CompanyFilter | null;
}

// What a list for an unknown company answers: nothing, and no company.
export function noCompanyList(page: number, limit: number) {
  return { submissions: [], total: 0, page, limit, totalPages: 0, company: null };
}
