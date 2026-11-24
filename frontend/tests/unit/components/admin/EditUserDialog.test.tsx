import { describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { EditUserDialog } from '@/components/admin/EditUserDialog';
import type { User } from '@/lib/users/types';

const ACME = '3f1f8e8e-1a2b-4c3d-9e8f-0a1b2c3d4e5f';
const GLOBEX = '4a2b8e8e-1a2b-4c3d-9e8f-0a1b2c3d4e5f';
vi.mock('@/components/admin/useCompanyOptions', () => ({
  useCompanyOptions: (current?: { id: string; name: string; is_active: boolean } | null) => ({
    options: [
      { id: '3f1f8e8e-1a2b-4c3d-9e8f-0a1b2c3d4e5f', name: 'Acme', is_active: true },
      { id: '4a2b8e8e-1a2b-4c3d-9e8f-0a1b2c3d4e5f', name: 'Globex', is_active: true },
      ...(current && !current.is_active ? [{ id: current.id, name: current.name, is_active: false }] : []),
    ],
  }),
}));

const user: User = {
  id: '7',
  email: 'ada@acme.example.com',
  role: 'client',
  company_id: ACME, company: { id: ACME, name: 'Acme', slug: 'acme', is_active: true },
  first_name: 'Ada',
  last_name: null,
  job_title: null,
  is_active: true,
  must_change_password: false,
  created_at: '',
  updated_at: '',
};

function setup(props: Partial<React.ComponentProps<typeof EditUserDialog>> = {}) {
  const onSave = vi.fn();
  const onCancel = vi.fn();
  render(<EditUserDialog user={user} saving={false} onCancel={onCancel} onSave={onSave} {...props} />);
  return { onSave, onCancel, ui: userEvent.setup() };
}

describe('EditUserDialog: details', () => {
  it('is a labelled dialog with every field filled from the user, focus on the first', async () => {
    setup();
    await waitFor(() => expect(screen.getByLabelText('First name')).toHaveFocus());
    expect(screen.getByRole('dialog', { name: 'Edit user' })).toBeInTheDocument();
    expect(screen.getByLabelText('First name')).toHaveValue('Ada');
    expect(screen.getByLabelText('Last name')).toHaveValue('');
    expect(screen.getByLabelText('Job title')).toHaveValue('');
    expect(screen.getByLabelText(/^Company/)).toHaveValue(ACME);
    expect(screen.getByLabelText(/^Company/)).toBeRequired();
    expect(screen.getByLabelText('Email')).toHaveValue('ada@acme.example.com');
  });

  it('saves only the changed fields, with no email step', async () => {
    const { onSave, ui } = setup();
    await ui.type(screen.getByLabelText('Last name'), 'Lovelace');
    await ui.type(screen.getByLabelText('Job title'), 'Engineer');
    await ui.selectOptions(screen.getByLabelText(/^Company/), 'Globex');
    await ui.click(screen.getByRole('button', { name: 'Save changes' }));
    expect(onSave).toHaveBeenCalledWith({ last_name: 'Lovelace', job_title: 'Engineer', company_id: GLOBEX });
  });

  it('keeps a client with a company, and lets staff have none', async () => {
    const { onSave, ui } = setup();
    await ui.selectOptions(screen.getByLabelText(/^Company/), '');
    await ui.click(screen.getByRole('button', { name: 'Save changes' }));
    expect(screen.getByLabelText(/^Company/)).toHaveAccessibleDescription("Choose the client's company");
    expect(onSave).not.toHaveBeenCalled();
  });

  it('keeps a deactivated current company as a marked option', () => {
    setup({ user: { ...user, role: 'admin', company: { id: 'old', name: 'Initech', slug: 'initech', is_active: false }, company_id: null } });
    expect(screen.getByLabelText(/^Company/)).not.toBeRequired();
    expect(screen.getByRole('option', { name: 'Initech (deactivated)' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'No company' })).toBeInTheDocument();
  });

  it('closes without saving when nothing changed', async () => {
    const { onSave, onCancel, ui } = setup();
    await ui.click(screen.getByRole('button', { name: 'Save changes' }));
    expect(onSave).not.toHaveBeenCalled();
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it('marks a field that breaks a rule and announces why, without saving', async () => {
    const { onSave, ui } = setup();
    await ui.clear(screen.getByLabelText('Email'));
    await ui.type(screen.getByLabelText('Email'), 'nope');
    await ui.click(screen.getByRole('button', { name: 'Save changes' }));
    const email = screen.getByLabelText('Email');
    expect(email).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByRole('alert')).toHaveTextContent('Invalid email format');
    expect(email).toHaveAccessibleDescription('Invalid email format');
    expect(onSave).not.toHaveBeenCalled();
  });

  it('shows why the last save failed in an alert', () => {
    setup({ error: 'Another account already uses that email' });
    expect(screen.getByRole('alert')).toHaveTextContent('Another account already uses that email');
  });

  it('Escape cancels while nothing is in progress', async () => {
    const first = setup();
    await first.ui.keyboard('{Escape}');
    expect(first.onCancel).toHaveBeenCalledTimes(1);
  });

  it('locks while saving', async () => {
    const { onCancel, ui } = setup({ saving: true });
    await ui.keyboard('{Escape}');
    expect(onCancel).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Saving...' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeDisabled();
  });
});

describe('EditUserDialog: email change', () => {
  async function changeEmail(ui: ReturnType<typeof userEvent.setup>) {
    await ui.clear(screen.getByLabelText('Email'));
    await ui.type(screen.getByLabelText('Email'), 'ada@new.example.com');
    await ui.type(screen.getByLabelText('Last name'), 'Lovelace');
    await ui.click(screen.getByRole('button', { name: 'Save changes' }));
  }

  it('asks first, naming both addresses, with focus on the confirm button', async () => {
    const { onSave, ui } = setup();
    await changeEmail(ui);
    expect(onSave).not.toHaveBeenCalled();
    const confirm = screen.getByRole('button', { name: 'Change email and save' });
    expect(confirm).toHaveFocus();
    expect(confirm).toHaveAccessibleDescription(/ada@acme\.example\.com.*ada@new\.example\.com/);
  });

  it('saves the email and the other changes once confirmed', async () => {
    const { onSave, ui } = setup();
    await changeEmail(ui);
    await ui.click(screen.getByRole('button', { name: 'Change email and save' }));
    expect(onSave).toHaveBeenCalledWith({ last_name: 'Lovelace', email: 'ada@new.example.com' });
  });

  it('Back returns to the form with the typed values kept', async () => {
    const { onSave, ui } = setup();
    await changeEmail(ui);
    await ui.click(screen.getByRole('button', { name: 'Back' }));
    expect(screen.getByLabelText('Email')).toHaveValue('ada@new.example.com');
    expect(onSave).not.toHaveBeenCalled();
  });

  it('locks the confirm step while saving', async () => {
    const onSave = vi.fn();
    const { rerender } = render(<EditUserDialog user={user} saving={false} onCancel={vi.fn()} onSave={onSave} />);
    await changeEmail(userEvent.setup());
    rerender(<EditUserDialog user={user} saving onCancel={vi.fn()} onSave={onSave} />);
    expect(screen.getByRole('button', { name: 'Saving...' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Back' })).toBeDisabled();
  });
});
