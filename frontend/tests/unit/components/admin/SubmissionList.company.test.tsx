// The submissions list filtered by company (#199): ?company=<slug> from a
// company's page narrows the list and names the company.
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { SubmissionList } from '@/components/admin/SubmissionList';
import { clearPageCache } from '@/lib/layout/pageCache';
import { companyFromUrl } from '@/lib/submissions/companyFromUrl';

const page = (company: unknown) => ({
  ok: true,
  json: async () => ({ submissions: [], total: 0, page: 1, limit: 50, totalPages: 1, ...(company === undefined ? {} : { company }) }),
});

beforeEach(() => {
  global.fetch = vi.fn();
  clearPageCache();
});

describe('companyFromUrl', () => {
  it('reads the company slug, or null', () => {
    expect(companyFromUrl('?company=acme-inc&status=approved')).toBe('acme-inc');
    expect(companyFromUrl('?company=')).toBeNull();
    expect(companyFromUrl('')).toBeNull();
  });
});

describe('SubmissionList by company', () => {
  it('asks only for the company submissions and names the company', async () => {
    window.history.replaceState(null, '', '/admin/submissions?company=acme-inc');
    (global.fetch as any).mockResolvedValue(page({ id: 'c1', name: 'Acme Inc', slug: 'acme-inc' }));
    render(<SubmissionList />);
    const link = await screen.findByRole('link', { name: 'Acme Inc' });
    expect(link).toHaveAttribute('href', '/admin/companies/acme-inc');
    expect(screen.getByRole('link', { name: 'Show every company' })).toHaveAttribute('href', '/admin/submissions');
    expect((global.fetch as any).mock.calls[0][0]).toContain('company=acme-inc');
  });

  it('shows the slug until the name loads, and says when no company has it', async () => {
    window.history.replaceState(null, '', '/admin/submissions?company=nope');
    let finish!: (value: unknown) => void;
    (global.fetch as any).mockReturnValue(new Promise((resolve) => (finish = resolve)));
    render(<SubmissionList />);
    expect(await screen.findByRole('link', { name: 'nope' })).toBeInTheDocument();
    finish(page(null));
    expect(await screen.findByText('No company has the address nope.')).toBeInTheDocument();
  });

  it('shows no company line without the filter', async () => {
    window.history.replaceState(null, '', '/admin/submissions');
    (global.fetch as any).mockResolvedValue(page(undefined));
    render(<SubmissionList />);
    expect(await screen.findByText('No submissions yet')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Show every company' })).not.toBeInTheDocument();
    expect((global.fetch as any).mock.calls[0][0]).not.toContain('company=');
  });
});
