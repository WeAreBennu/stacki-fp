// The Companies list search: a company matches when its name, main contact
// email or a city contains the query, ignoring case and surrounding spaces.

import type { Company } from './types';

type Searchable = Pick<Company, 'name' | 'contact_email' | 'billing_city' | 'shipping_city'>;

export function searchCompanies<T extends Searchable>(companies: readonly T[], query: string): T[] {
  const needle = query.trim().toLowerCase();
  if (!needle) return [...companies];
  const haystack = (company: T) => [company.name, company.contact_email, company.billing_city, company.shipping_city];
  return companies.filter((company) => haystack(company).some((text) => text?.toLowerCase().includes(needle)));
}
