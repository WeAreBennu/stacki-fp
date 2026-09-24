import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { FormBuilderList } from '@/components/dev/FormBuilderList';

vi.mock('@/lib/db/authFetch', () => ({
  authFetch: vi.fn(),
}));

vi.mock('@/components/dev/FormPermissionsDialog', () => ({
  FormPermissionsDialog: ({ formName, open }: { formName: string; open: boolean }) =>
    open ? <div>Assign Access dialog for {formName}</div> : null,
}));

import { authFetch } from '@/lib/db/authFetch';

const schema = {
  id: 'form-1',
  slug: 'intake-form',
  name: 'Intake Form',
  version: 1,
  steps: [{ id: 'step_1', title: 'Step 1', fields: [] }],
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
  created_by: 'dev-1',
};

describe('FormBuilderList', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(authFetch).mockResolvedValue({
      ok: true,
      json: async () => ({ schemas: [schema] }),
    } as any);
  });

  it('opens the Assign Access dialog for the clicked form', async () => {
    const user = userEvent.setup();
    render(<FormBuilderList />);

    await waitFor(() => screen.getByText('Intake Form'));
    await user.click(screen.getByRole('button', { name: /assign access/i }));

    expect(screen.getByText('Assign Access dialog for Intake Form')).toBeInTheDocument();
  });
  it('opens Edit and Preview by slug, never by database id', async () => {
    const user = userEvent.setup();
    const open = vi.spyOn(window, 'open').mockImplementation(() => null);
    Object.defineProperty(window, 'location', { value: { href: '' }, writable: true });
    render(<FormBuilderList />);

    await waitFor(() => screen.getByText('Intake Form'));
    await user.click(screen.getByRole('button', { name: 'Preview' }));
    expect(open).toHaveBeenCalledWith('/forms/intake-form', '_blank');

    await user.click(screen.getByRole('button', { name: 'Edit' }));
    expect(window.location.href).toBe('/dev/forms/intake-form/edit');
  });
});
