import type {
  BuildSheetMetricRow,
  CompanyLabelRow,
  CustomerSubmissionStat,
  ProfileLabelRow,
} from './types';

function customerIdentity(
  row: BuildSheetMetricRow,
  companies: Map<string, CompanyLabelRow>,
  profiles: Map<string, ProfileLabelRow>,
): { key: string; label: string; companySlug: string | null } {
  const profile = profiles.get(row.user_id);
  const companyId = row.company_id ?? profile?.company_id ?? null;
  const company = companyId ? companies.get(companyId) : undefined;
  if (company) return { key: `company:${company.id}`, label: company.name, companySlug: company.slug };

  const fullName = [profile?.first_name, profile?.last_name].filter(Boolean).join(' ').trim();
  const label = fullName || profile?.email || 'Unknown customer';
  return { key: `user:${row.user_id}`, label, companySlug: null };
}

export function summarizeCustomers(
  submitted: BuildSheetMetricRow[],
  companyRows: CompanyLabelRow[],
  profileRows: ProfileLabelRow[],
  limit: number,
): CustomerSubmissionStat[] {
  const companies = new Map(companyRows.map((c) => [c.id, c]));
  const profiles = new Map(profileRows.map((p) => [p.id, p]));
  const byCustomer = new Map<string, CustomerSubmissionStat>();

  for (const row of submitted) {
    const id = customerIdentity(row, companies, profiles);
    const timestamp = row.submitted_at ?? row.created_at;
    const existing = byCustomer.get(id.key);
    if (existing) {
      existing.submissionCount += 1;
      if (timestamp > existing.lastSubmittedAt) existing.lastSubmittedAt = timestamp;
    } else {
      byCustomer.set(id.key, {
        label: id.label,
        companySlug: id.companySlug,
        submissionCount: 1,
        lastSubmittedAt: timestamp,
      });
    }
  }

  return [...byCustomer.values()]
    .sort((a, b) => b.submissionCount - a.submissionCount || b.lastSubmittedAt.localeCompare(a.lastSubmittedAt) || a.label.localeCompare(b.label))
    .slice(0, limit);
}
