import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { AvailableFormsPage } from '@/components/forms/AvailableFormsPage';

vi.mock('@/components/forms/AvailableForms', () => ({
  AvailableForms: () => <div>Real available forms</div>,
}));

vi.mock('@/lib/db/supabase', () => ({
  supabase: {
    auth: {
      getSession: vi.fn().mockResolvedValue({ data: { session: { access_token: 'x' } } }),
    },
  },
}));

describe('AvailableFormsPage', () => {
  it('renders AvailableForms once the auth guard passes', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({ ok: true, json: async () => ({ role: 'client' }) })
    );

    render(<AvailableFormsPage />);

    expect(await screen.findByText('Real available forms')).toBeInTheDocument();
  });
});
