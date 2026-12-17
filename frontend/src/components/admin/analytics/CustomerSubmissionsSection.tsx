import { emptyBlock, linkButton, mono, table, td, th, tr } from '@/components/admin/adminStyles';
import { eyebrow } from '@/components/ui/traveler';
import type { CustomerSubmissionStat } from '@/lib/analytics/types';
import { isoDate } from '@/lib/format/isoDate';
import { cn } from '@/lib/utils';

interface CustomerSubmissionsSectionProps {
  customers: CustomerSubmissionStat[];
}

export function CustomerSubmissionsSection({ customers }: CustomerSubmissionsSectionProps) {
  return (
    <section aria-labelledby="customers-heading" className="min-w-0 space-y-3">
      <div className="flex min-h-6 items-end justify-between gap-4">
        <h2 id="customers-heading" className={eyebrow}>Top submitting customers</h2>
        <a href="/admin/submissions" className={linkButton}>
          View submissions
        </a>
      </div>
      {customers.length === 0 ? (
        <p className={cn(emptyBlock, 'py-6 text-sm')}>
          No submissions in this period. Select a wider date range or review active drafts under Submissions.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className={table}>
            <thead>
              <tr>
                <th scope="col" className={th}>Customer</th>
                <th scope="col" className={cn(th, 'text-right')}>Submissions</th>
                <th scope="col" className={cn(th, 'text-right')}>Latest</th>
              </tr>
            </thead>
            <tbody>
              {customers.map((row) => (
                <tr key={row.companySlug ? `c:${row.companySlug}` : `u:${row.label}:${row.lastSubmittedAt}`} className={tr}>
                  <td className={cn(td, 'text-sm text-foreground')}>
                    {row.companySlug ? (
                      <a href={`/admin/companies/${row.companySlug}`} className={linkButton}>
                        {row.label}
                      </a>
                    ) : (
                      row.label
                    )}
                  </td>
                  <td className={cn(td, mono, 'text-right')}>{row.submissionCount}</td>
                  <td className={cn(td, mono, 'text-right')}>{isoDate(row.lastSubmittedAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
