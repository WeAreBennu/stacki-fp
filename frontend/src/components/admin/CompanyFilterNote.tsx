// Says the submissions list shows one company's submissions (#199), with a
// link back to the company's page and one to every company's submissions.

import { linkButton } from './adminStyles';

interface CompanyFilterNoteProps {
  slug: string;
  // The company's name once the list has loaded; null when the slug names none.
  name: string | null | undefined;
}

export function CompanyFilterNote({ slug, name }: CompanyFilterNoteProps) {
  return (
    <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
      {name === null ? (
        <span>No company has the address {slug}.</span>
      ) : (
        <span>
          Company: <a href={`/admin/companies/${encodeURIComponent(slug)}`} className={linkButton}>{name ?? slug}</a>
        </span>
      )}
      <a href="/admin/submissions" className={linkButton}>Show every company</a>
    </p>
  );
}
