// One titled section of a company's page (/admin/companies/<slug>): a
// labelled region. Details and Status now; #199 adds Clients and
// Submissions as further sections.

import type { ReactNode } from 'react';

interface CompanySectionProps {
  // Unique on the page: names the region through aria-labelledby.
  id: string;
  title: string;
  description?: string;
  // Buttons shown beside the title.
  actions?: ReactNode;
  children: ReactNode;
}

export function CompanySection({ id, title, description, actions, children }: CompanySectionProps) {
  const headingId = `${id}-heading`;
  return (
    <section id={id} aria-labelledby={headingId} className="flex flex-col gap-4 rounded-xl border border-border bg-card p-6 sm:p-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 id={headingId} className="text-title-3">
            {title}
          </h2>
          {description && <p className="mt-1.5 text-sm text-muted-foreground">{description}</p>}
        </div>
        {actions}
      </div>
      {children}
    </section>
  );
}
