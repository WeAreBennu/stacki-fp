import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { BuildSheetPage } from '@/components/forms/BuildSheetPage';

vi.mock('@/components/flows/FlowRunner', () => ({
  FlowRunner: () => <div>Flow runner stub</div>,
}));

vi.mock('@/lib/db/supabase', () => ({
  supabase: {
    auth: {
      getSession: vi.fn().mockResolvedValue({ data: { session: { access_token: 'x' } } }),
    },
  },
}));

describe('BuildSheetPage', () => {
  it('renders the flow runner once the auth guard passes', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({ ok: true, json: async () => ({ role: 'client' }) })
    );

    render(<BuildSheetPage />);

    expect(await screen.findByText('Flow runner stub')).toBeInTheDocument();
  });
});
