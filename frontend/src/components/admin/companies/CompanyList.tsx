// Companies (/admin/companies, #198): every client company with a search,
// and Add company. A company opens on its own page by its slug. Changes are
// announced in a status line so screen reader users hear what happened.

import { useEffect, useState } from 'react';
import { CircleAlert, CircleCheck, Plus } from 'lucide-react';
import { eyebrow, fieldClass, pageHeader, pageTitle } from '@/components/ui/traveler';
import { authFetch } from '@/lib/db/authFetch';
import { cn } from '@/lib/utils';
import { listCompaniesRequest } from '@/lib/companies/companyRequests';
import { searchCompanies } from '@/lib/companies/searchCompanies';
import type { Company } from '@/lib/companies/types';
import { alertDestructive, fieldLabel, pageFacts, pageMain, primaryButton } from '../adminStyles';
import { CompanyFormDialog } from './CompanyFormDialog';
import { CompanyTable } from './CompanyTable';

export function CompanyList() {
  const [companies, setCompanies] = useState<Company[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [adding, setAdding] = useState(false);
  const [notice, setNotice] = useState('');

  const load = async () => {
    const result = await listCompaniesRequest(authFetch);
    if (result.ok) setCompanies(result.data);
    else setError(result.message);
  };

  useEffect(() => {
    load();
  }, []);

  const shown = searchCompanies(companies ?? [], query);
  const active = (companies ?? []).filter((company) => company.is_active).length;

  return (
    <main className={pageMain}>
      <header className={pageHeader}>
        <div>
          <p className={eyebrow}>Admin · Companies</p>
          <h1 className={pageTitle}>Companies</h1>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          {companies && (
            <p className={pageFacts}>
              {companies.length} companies · {active} active
            </p>
          )}
          <button type="button" className={primaryButton} onClick={() => {
              setNotice('');
              setAdding(true);
            }}>
            <Plus aria-hidden="true" />
            Add company
          </button>
        </div>
      </header>

      <p role="status" className="flex items-center gap-2 text-sm font-semibold text-success empty:hidden">
        {notice && <CircleCheck aria-hidden="true" className="size-4 shrink-0" />}
        {notice}
      </p>

      {error && (
        <div role="alert" className={alertDestructive}>
          <CircleAlert aria-hidden="true" />
          <span className="min-w-0 flex-1">{error}</span>
        </div>
      )}

      <div role="search" className="flex max-w-md flex-col gap-1.5">
        <label htmlFor="company-search" className={fieldLabel}>
          Search companies
        </label>
        <input
          id="company-search"
          type="search"
          className={cn(fieldClass, 'w-full')}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      </div>

      {companies === null && !error ? (
        <p className="text-sm text-muted-foreground">Loading companies...</p>
      ) : (
        <CompanyTable companies={shown} emptyText={query.trim() ? 'No company matches your search.' : 'No companies yet.'} />
      )}

      {adding && (
        <CompanyFormDialog
          company={null}
          onCancel={() => setAdding(false)}
          onSaved={(company) => {
            setAdding(false);
            setNotice(`Added ${company.name}`);
            load();
          }}
        />
      )}
    </main>
  );
}
