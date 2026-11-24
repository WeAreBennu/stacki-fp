// A company's details as read-only text (#198): contacts, both addresses
// and notes. An empty value reads "Not set".

import { eyebrow } from '@/components/ui/traveler';
import { formatAddress } from '@/lib/companies/address';
import type { Company } from '@/lib/companies/types';

interface CompanyDetailsProps {
  company: Company;
}

export function CompanyDetails({ company }: CompanyDetailsProps) {
  const rows: [string, string | null][] = [
    ['Main phone', company.main_phone],
    ['Main contact email', company.contact_email],
    ['Billing address', formatAddress(company, 'billing')],
    ['Shipping address', formatAddress(company, 'shipping')],
    ['Notes', company.notes],
  ];
  return (
    <dl className="grid gap-4 sm:grid-cols-2">
      {rows.map(([label, value]) => (
        <div key={label} className="flex flex-col gap-0.5">
          <dt className={eyebrow}>{label}</dt>
          <dd className="whitespace-pre-line break-words text-sm">
            {value ?? <span className="text-muted-foreground">Not set</span>}
          </dd>
        </div>
      ))}
    </dl>
  );
}
