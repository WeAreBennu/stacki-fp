// The Submissions section of a company's page (#199).
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';

const { authFetch } = vi.hoisted(() => ({ authFetch: vi.fn() }));
vi.mock('@/lib/db/authFetch', () => ({ authFetch }));

import { CompanySubmissions } from '@/components/admin/companies/CompanySubmissions';

const reply = (body: unknown, ok = true) => ({ ok, status: ok ? 200 : 500, json: async () => body });
const sheet = (id: string) => ({ id, reference: `QP-${id}`, user_email: `${id}@acme.example`, status: 'submitted', created_at: '2026-11-03T10:00:00Z' });

beforeEach(() => vi.clearAllMocks());

describe('CompanySubmissions', () => {
  it('lists the latest submissions and links the filtered list', async () => {
    authFetch.mockResolvedValue(reply({ submissions: [sheet('1'), sheet('2')], total: 7 }));
    render(<CompanySubmissions slug="acme-inc" />);
    expect(screen.getByText('Loading submissions...')).toBeInTheDocument();
    const table = await screen.findByRole('table', { name: 'Latest submissions of this company' });
    expect(within(table).getAllByRole('row')).toHaveLength(3);
    expect(table).toHaveTextContent('QP-1');
    expect(table).toHaveTextContent('2026-11-03');
    expect(screen.getByRole('link', { name: 'View all 7 submissions' })).toHaveAttribute('href', '/admin/submissions?company=acme-inc');
    expect(authFetch).toHaveBeenCalledWith('/api/submissions?company=acme-inc&limit=5', { method: 'GET' });
  });

  it('counts one submission in the singular', async () => {
    authFetch.mockResolvedValue(reply({ submissions: [sheet('1')], total: 1 }));
    render(<CompanySubmissions slug="acme-inc" />);
    expect(await screen.findByRole('link', { name: 'View all 1 submission' })).toBeInTheDocument();
  });

  it('says when there are none, or why they did not load', async () => {
    authFetch.mockResolvedValueOnce(reply({ submissions: [], total: 0 }));
    const { unmount } = render(<CompanySubmissions slug="acme-inc" />);
    expect(await screen.findByText('No submissions yet')).toBeInTheDocument();
    unmount();
    authFetch.mockResolvedValueOnce(reply({ error: 'db down' }, false));
    render(<CompanySubmissions slug="acme-inc" />);
    expect(await screen.findByRole('alert')).toHaveTextContent('db down');
  });
});
