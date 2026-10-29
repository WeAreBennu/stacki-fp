import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { DeleteUserDialog } from '@/components/admin/DeleteUserDialog';
import type { User } from '@/lib/users/types';

const user = { id: '7', email: 'old@acme.example.com' } as User;

describe('DeleteUserDialog', () => {
  it('Escape cancels while nothing is in progress', async () => {
    const onCancel = vi.fn();
    render(<DeleteUserDialog user={user} deleting={false} onCancel={onCancel} onConfirm={vi.fn()} />);
    await userEvent.setup().keyboard('{Escape}');
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it('stays open and locks its buttons while the delete runs', async () => {
    const onCancel = vi.fn();
    render(<DeleteUserDialog user={user} deleting onCancel={onCancel} onConfirm={vi.fn()} />);
    await userEvent.setup().keyboard('{Escape}');

    expect(onCancel).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Deleting...' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeDisabled();
  });

  it('confirms with Delete user', async () => {
    const onConfirm = vi.fn();
    render(<DeleteUserDialog user={user} deleting={false} onCancel={vi.fn()} onConfirm={onConfirm} />);
    await userEvent.setup().click(screen.getByRole('button', { name: 'Delete user' }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });
});
