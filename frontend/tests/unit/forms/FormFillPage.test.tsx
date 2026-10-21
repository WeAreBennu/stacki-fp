import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { FormFillPage } from '@/components/forms/FormFillPage';

vi.mock('@/components/forms/FormFill', () => ({
  FormFill: ({ formId }: { formId: string }) => <div>Real form fill: {formId}</div>,
}));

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

describe('FormFillPage', () => {
  it('renders FormFill with the given formId once the auth guard passes', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({ ok: true, json: async () => ({ role: 'client' }) })
    );

    render(<FormFillPage formId="form-1" />);

    expect(await screen.findByText('Real form fill: form-1')).toBeInTheDocument();
  });

  it('renders the flow runner for a flow form', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({ ok: true, json: async () => ({ role: 'client' }) })
    );

    render(<FormFillPage formId="form-1" formKind="flow" />);

    expect(await screen.findByText('Flow runner stub')).toBeInTheDocument();
    expect(screen.queryByText('Real form fill: form-1')).not.toBeInTheDocument();
  });
});
