import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { AvailableForms } from '@/components/forms/AvailableForms';

vi.mock('@/lib/db/authFetch', () => ({
  authFetch: vi.fn(),
}));

import { authFetch } from '@/lib/db/authFetch';

const schemas = [
  { id: 'form-1', slug: 'dicing-order', name: 'Dicing Order', description: 'Order a dicing run' },
  { id: 'form-2', slug: 'assembly-order', name: 'Assembly Order' },
];

describe('AvailableForms', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('lists the forms available to the signed-in user', async () => {
    vi.mocked(authFetch).mockResolvedValue({ ok: true, json: async () => ({ schemas }) } as any);

    render(<AvailableForms />);

    await waitFor(() => expect(screen.getByText('Dicing Order')).toBeInTheDocument());
    expect(screen.getByText('Assembly Order')).toBeInTheDocument();
    expect(screen.getByText('Order a dicing run')).toBeInTheDocument();
  });

  it('links each form to its fill-out page by slug, never by database id', async () => {
    vi.mocked(authFetch).mockResolvedValue({ ok: true, json: async () => ({ schemas }) } as any);

    render(<AvailableForms />);

    await waitFor(() => screen.getByText('Dicing Order'));
    expect(screen.getByRole('link', { name: /Dicing Order/i })).toHaveAttribute('href', '/forms/dicing-order');
  });

  it('shows an empty state when no forms are available', async () => {
    vi.mocked(authFetch).mockResolvedValue({ ok: true, json: async () => ({ schemas: [] }) } as any);

    render(<AvailableForms />);

    await waitFor(() => expect(screen.getByText(/no build sheets yet/i)).toBeInTheDocument());
  });

  it('shows an error when the request fails', async () => {
    vi.mocked(authFetch).mockResolvedValue({ ok: false } as any);

    render(<AvailableForms />);

    await waitFor(() => expect(screen.getByText(/failed to load forms/i)).toBeInTheDocument());
  });
});
