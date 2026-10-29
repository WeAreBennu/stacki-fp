// Delete form in the form builder (soft delete: submissions and revisions stay).

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

vi.mock('@/lib/db/authFetch', () => ({ authFetch: vi.fn() }));

import { authFetch } from '@/lib/db/authFetch';
import { DeleteFormControl } from '@/components/dev/DeleteFormControl';

describe('DeleteFormControl', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    Object.defineProperty(window, 'location', {
      value: { href: 'http://localhost/dev/forms/intake/edit' },
      writable: true,
      configurable: true,
    });
  });

  it('deletes the form after confirmation and returns to the form list', async () => {
    vi.mocked(authFetch).mockResolvedValue({ ok: true, status: 204 } as Response);
    const user = userEvent.setup();
    render(<DeleteFormControl formId="form-1" formName="Intake" />);

    await user.click(screen.getByRole('button', { name: 'Delete form' }));
    expect(authFetch).not.toHaveBeenCalled();

    const dialog = screen.getByRole('dialog', { name: 'Delete this form?' });
    await user.click(within(dialog).getByRole('button', { name: 'Delete' }));

    expect(authFetch).toHaveBeenCalledWith('/api/forms/form-1', { method: 'DELETE' });
    expect(window.location.href).toBe('/dev/forms');
  });

  it('shows why a refused delete failed and stays on the page', async () => {
    vi.mocked(authFetch).mockResolvedValue({
      ok: false,
      status: 409,
      json: async () => ({ error: 'This module is used by the build sheet flow' }),
    } as Response);
    const user = userEvent.setup();
    render(<DeleteFormControl formId="mod-1" formName="Die info" />);

    await user.click(screen.getByRole('button', { name: 'Delete form' }));
    const dialog = screen.getByRole('dialog', { name: 'Delete this form?' });
    await user.click(within(dialog).getByRole('button', { name: 'Delete' }));

    expect(within(dialog).getByRole('alert')).toHaveTextContent('This module is used by the build sheet flow');
    expect(window.location.href).toBe('http://localhost/dev/forms/intake/edit');
  });

  it('falls back to a generic message when the refusal has no reason', async () => {
    vi.mocked(authFetch).mockResolvedValue({
      ok: false,
      status: 500,
      json: async () => {
        throw new Error('not json');
      },
    } as unknown as Response);
    const user = userEvent.setup();
    render(<DeleteFormControl formId="form-1" formName="" />);

    await user.click(screen.getByRole('button', { name: 'Delete form' }));
    const dialog = screen.getByRole('dialog', { name: 'Delete this form?' });
    expect(dialog).toHaveTextContent('This form will leave the form list');
    await user.click(within(dialog).getByRole('button', { name: 'Delete' }));

    expect(within(dialog).getByRole('alert')).toHaveTextContent('Failed to delete the form');
  });

  it('closes without deleting on Cancel or Escape', async () => {
    const user = userEvent.setup();
    render(<DeleteFormControl formId="form-1" formName="Intake" />);

    await user.click(screen.getByRole('button', { name: 'Delete form' }));
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Delete form' }));
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(authFetch).not.toHaveBeenCalled();
  });
});
