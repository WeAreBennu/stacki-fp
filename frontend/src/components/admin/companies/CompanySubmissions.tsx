// The Submissions section of a company's page (#199): how many build
// sheets were submitted for the company, the latest few, and a link to the
// submissions list filtered by the company. A client who moved away keeps
// their past submissions here.

import { useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { authFetch } from '@/lib/db/authFetch';
import { companySubmissionsUrl, recentSubmissionsRequest } from '@/lib/companies/companySubmissions';
import { isoDate } from '@/lib/format/isoDate';
import type { SubmissionListResponse } from '@/lib/submissions/types';
import { cn } from '@/lib/utils';
import { StatusMark } from '../StatusMark';
import { emptyBlock, linkButton, mono, table, td, th, tr } from '../adminStyles';

interface CompanySubmissionsProps {
  slug: string;
}

type Recent = { state: 'loading' } | { state: 'error'; message: string } | { state: 'ready'; list: SubmissionListResponse };

function useRecentSubmissions(slug: string): Recent {
  const [recent, setRecent] = useState<Recent>({ state: 'loading' });
  useEffect(() => {
    void recentSubmissionsRequest(authFetch, slug).then((result) =>
      setRecent(result.ok ? { state: 'ready', list: result.data } : { state: 'error', message: result.message }),
    );
  }, [slug]);
  return recent;
}

const plural = (count: number) => `${count} submission${count === 1 ? '' : 's'}`;

export function CompanySubmissions({ slug }: CompanySubmissionsProps) {
  const recent = useRecentSubmissions(slug);
  if (recent.state === 'loading') return <p className="text-sm text-muted-foreground">Loading submissions...</p>;
  if (recent.state === 'error') return <p role="alert" className="text-sm text-destructive">{recent.message}</p>;
  const { submissions, total } = recent.list;
  if (total === 0) return <p className={emptyBlock}>No submissions yet</p>;
  return (
    <div className="flex flex-col gap-4">
      <div className="relative overflow-x-auto">
        <table className={table}>
          <caption className="sr-only">Latest submissions of this company</caption>
          <thead>
            <tr>
              {['Reference', 'Client', 'Status', 'Received'].map((label) => (
                <th key={label} scope="col" className={th}>{label}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {submissions.map((submission) => (
              <tr key={submission.id} className={tr}>
                <td className={cn(td, mono)}>{submission.reference}</td>
                <td className={cn(td, 'max-w-64 truncate font-mono text-xs')}>{submission.user_email}</td>
                <td className={td}><StatusMark status={submission.status} /></td>
                <td className={cn(td, mono)}>{isoDate(submission.created_at)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <a href={companySubmissionsUrl(slug)} className={linkButton}>
        View all {plural(total)}
        <ArrowRight aria-hidden="true" className="ml-1 size-4" />
      </a>
    </div>
  );
}
