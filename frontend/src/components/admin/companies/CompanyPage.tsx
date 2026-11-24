// A company's page (/admin/companies/<slug>, #198), admins only. The page
// is sectioned: Details, Clients and Submissions (#199), and Status. The
// company and the client sign-in mode come from the server (read by slug),
// so the page needs no request to show the company.

import { useState } from 'react';
import { ArrowLeft, CircleCheck, Pencil } from 'lucide-react';
import { RequireAuth } from '@/components/auth/RequireAuth';
import { eyebrow, pageHeader, pageTitle } from '@/components/ui/traveler';
import type { ClientSignInMode } from '@/lib/auth/clientSignInMode';
import type { Company } from '@/lib/companies/types';
import { linkButton, outlineButton } from '../adminStyles';
import { CompanyDetails } from './CompanyDetails';
import { CompanyFormDialog } from './CompanyFormDialog';
import { CompanySection } from './CompanySection';
import { CompanyStatus } from './CompanyStatus';
import { CompanySubmissions } from './CompanySubmissions';
import { CompanyClients } from './clients/CompanyClients';

interface CompanyPageProps {
  company: Company;
  // Decides whether a new client gets a password or an invite email.
  mode?: ClientSignInMode;
}

export function CompanyPage({ company: initial, mode = 'password' }: CompanyPageProps) {
  const [company, setCompany] = useState(initial);
  const [editing, setEditing] = useState(false);
  const [notice, setNotice] = useState('');

  const changed = (next: Company, message: string) => {
    setCompany(next);
    setNotice(message);
  };

  return (
    <RequireAuth allowedRoles={['admin']}>
      <main className="mx-auto flex w-full max-w-[880px] flex-col gap-6 px-4 py-8 sm:px-8">
        <a href="/admin/companies" className={linkButton}>
          <ArrowLeft aria-hidden="true" className="mr-1 size-4" />
          All companies
        </a>
        <header className={pageHeader}>
          <div>
            <p className={eyebrow}>Admin · Company{company.is_active ? '' : ' · Deactivated'}</p>
            <h1 className={pageTitle}>{company.name}</h1>
          </div>
        </header>

        <p role="status" className="flex items-center gap-2 text-sm font-semibold text-success empty:hidden">
          {notice && <CircleCheck aria-hidden="true" className="size-4 shrink-0" />}
          {notice}
        </p>

        <CompanySection
          id="details"
          title="Details"
          description="Contacts and addresses. A new build sheet starts with the name, address and main phone filled in."
          actions={
            <button type="button" className={outlineButton} onClick={() => setEditing(true)}>
              <Pencil aria-hidden="true" />
              Edit details
            </button>
          }
        >
          <CompanyDetails company={company} />
        </CompanySection>

        <CompanySection
          id="clients"
          title="Clients"
          description="The company's users. The main contact is filled in as a contact on new build sheets."
        >
          <CompanyClients company={company} mode={mode} onCompanyChanged={changed} onNotice={setNotice} />
        </CompanySection>

        <CompanySection id="submissions" title="Submissions" description="Build sheets submitted for this company.">
          <CompanySubmissions slug={company.slug} />
        </CompanySection>

        <CompanySection id="status" title="Status">
          <CompanyStatus
            company={company}
            onChanged={changed}
            onDeleted={() => {
              window.location.href = '/admin/companies';
            }}
          />
        </CompanySection>

        {editing && (
          <CompanyFormDialog
            company={company}
            onCancel={() => setEditing(false)}
            onSaved={(next) => {
              setEditing(false);
              changed(next, `Saved ${next.name}`);
            }}
          />
        )}
      </main>
    </RequireAuth>
  );
}
