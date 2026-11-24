// The companies table on /admin/companies: name (linking to the company's
// page by its slug), main contact, phone and status.

import { cn } from '@/lib/utils';
import type { Company } from '@/lib/companies/types';
import { MarkDot, markClass } from '../StatusMark';
import { cellSub, emptyBlock, linkButton, table, td, th, tr } from '../adminStyles';

interface CompanyTableProps {
  companies: readonly Company[];
  // Shown when the list is empty: no companies, or none match the search.
  emptyText: string;
}

const dash = <span className="text-muted-foreground">-</span>;

export function CompanyTable({ companies, emptyText }: CompanyTableProps) {
  if (companies.length === 0) return <p className={emptyBlock}>{emptyText}</p>;
  return (
    <div className="overflow-x-auto">
      <table className={table}>
        <caption className="sr-only">Client companies</caption>
        <thead>
          <tr>
            {['Company', 'Contact email', 'Phone', 'Status'].map((label) => (
              <th key={label} scope="col" className={th}>
                {label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {companies.map((company) => (
            <tr key={company.id} className={tr}>
              <td className={td}>
                <a href={`/admin/companies/${company.slug}`} className={linkButton}>
                  {company.name}
                </a>
                {company.billing_city && <div className={cellSub}>{company.billing_city}</div>}
              </td>
              <td className={cn(td, 'break-all font-mono text-xs')}>{company.contact_email ?? dash}</td>
              <td className={td}>{company.main_phone ?? dash}</td>
              <td className={td}>
                <span className={cn(markClass, company.is_active ? 'text-success' : 'text-muted-foreground')}>
                  <MarkDot />
                  {company.is_active ? 'Active' : 'Deactivated'}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
