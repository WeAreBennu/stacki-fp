import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

vi.mock('@/lib/db/supabase', () => ({
  supabase: { auth: { getSession: vi.fn().mockResolvedValue({ data: { session: { access_token: 't' } } }) } },
}));

import { MultiStepForm } from '@/components/forms/MultiStepForm';
import type { FormSchema } from '@/lib/forms/types';

beforeEach(() => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true }));
});

const schema = {
  id: 'f',
  name: 'F',
  steps: [{ id: 's', title: 'Only step', fields: [{ id: 'note', type: 'text', label: 'Note' }] }],
} as unknown as FormSchema;

describe('MultiStepForm submit failures', () => {
  it('shows a generic message when the submit fails with something other than an Error', async () => {
    const onSubmit = vi.fn().mockRejectedValue('offline');
    render(<MultiStepForm schema={schema} onSubmit={onSubmit} />);
    await userEvent.click(screen.getByRole('button', { name: 'Submit' }));
    expect(await screen.findByText('Failed to submit form')).toBeInTheDocument();
  });
});
