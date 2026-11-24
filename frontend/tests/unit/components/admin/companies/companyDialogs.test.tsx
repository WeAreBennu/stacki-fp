// Escape closes the company dialogs, but never while a request is running.
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

const { authFetch } = vi.hoisted(() => ({ authFetch: vi.fn() }));
vi.mock('@/lib/db/authFetch', () => ({ authFetch }));
vi.mock('@/components/auth/RequireAuth', () => ({ RequireAuth: ({ children }: { children: React.ReactNode }) => children }));

import { DeleteCompanyDialog } from '@/components/admin/companies/DeleteCompanyDialog';
import { CompanyPage } from '@/components/admin/companies/CompanyPage';
import { ACME } from '../../../lib/companies/fakeStore';

describe('company dialogs and Escape', () => {
  it('Escape cancels a delete, except while deleting', async () => {
    const onCancel = vi.fn();
    const { rerender } = render(<DeleteCompanyDialog name="Acme" deleting={false} onCancel={onCancel} onConfirm={vi.fn()} />);
    await userEvent.keyboard('{Escape}');
    expect(onCancel).toHaveBeenCalledTimes(1);
    rerender(<DeleteCompanyDialog name="Acme" deleting onCancel={onCancel} onConfirm={vi.fn()} />);
    expect(screen.getByRole('button', { name: 'Deleting...' })).toBeDisabled();
    await userEvent.keyboard('{Escape}');
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it('Escape closes the edit dialog, except while saving', async () => {
    const user = userEvent.setup();
    render(<CompanyPage company={ACME} />);
    await user.click(screen.getByRole('button', { name: 'Edit details' }));
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Edit details' }));
    await user.type(screen.getByRole('textbox', { name: 'Main phone' }), '5');
    authFetch.mockReturnValueOnce(new Promise(() => {}));
    await user.click(screen.getByRole('button', { name: 'Save changes' }));
    expect(screen.getByRole('button', { name: 'Saving...' })).toBeDisabled();
    await user.keyboard('{Escape}');
    expect(screen.getByRole('dialog', { name: 'Edit company' })).toBeInTheDocument();
  });
});
