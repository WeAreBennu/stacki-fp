// The company the admin submissions list is filtered by (#199): the slug in
// ?company=<slug>, as a company's page links it; null for every company.

export function companyFromUrl(search: string): string | null {
  return new URLSearchParams(search).get('company')?.trim() || null;
}
