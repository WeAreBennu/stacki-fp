import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BuildSheetPage } from '@/components/forms/BuildSheetPage';

vi.mock('@/components/flows/FlowRunner', () => ({
  FlowRunner: ({ onDraftSaved }: { onDraftSaved(): void }) => (
    <button type="button" onClick={onDraftSaved}>Flow runner stub</button>
  ),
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

  it('sends the customer to submission history after Save Draft', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({ ok: true, json: async () => ({ role: 'client' }) })
    );
    const assign = vi.fn();
    vi.stubGlobal('location', { ...window.location, assign });

    render(<BuildSheetPage />);
    await userEvent.click(await screen.findByRole('button', { name: 'Flow runner stub' }));

    expect(assign).toHaveBeenCalledWith('/submissions?saved=draft');
    vi.unstubAllGlobals();
  });
});
