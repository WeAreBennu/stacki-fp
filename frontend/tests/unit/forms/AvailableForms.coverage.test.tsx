import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { AvailableForms } from '@/components/forms/AvailableForms';

vi.mock('@/lib/db/authFetch', () => ({
  authFetch: vi.fn(),
}));

import { authFetch } from '@/lib/db/authFetch';

describe('AvailableForms (coverage)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('shows the empty state when the response has no schemas key', async () => {
    vi.mocked(authFetch).mockResolvedValue({ ok: true, json: async () => ({}) } as any);

    render(<AvailableForms />);

    expect(await screen.findByText(/no build sheets yet/i)).toBeInTheDocument();
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  });

  it('shows a generic error when the request rejects with a non-Error value', async () => {
    vi.mocked(authFetch).mockRejectedValue('network down');

    render(<AvailableForms />);

    expect(await screen.findByText('Failed to load forms')).toBeInTheDocument();
    expect(screen.queryByText('network down')).not.toBeInTheDocument();
  });

  it('shows the thrown message when the request rejects with an Error', async () => {
    vi.mocked(authFetch).mockRejectedValue(new Error('Session expired'));

    render(<AvailableForms />);

    expect(await screen.findByText('Session expired')).toBeInTheDocument();
  });
});
