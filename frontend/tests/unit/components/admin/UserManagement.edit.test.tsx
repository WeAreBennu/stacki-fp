// User management (#197): Edit user and Reactivate from the table.

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { UserManagement } from '@/components/admin/UserManagement';
import type { User } from '@/lib/users/types';

const ACME = '3f1f8e8e-1a2b-4c3d-9e8f-0a1b2c3d4e5f';
vi.mock('@/components/admin/useCompanyOptions', () => ({
  useCompanyOptions: (current?: { id: string; name: string; is_active: boolean } | null) => ({
    options: [
      { id: '3f1f8e8e-1a2b-4c3d-9e8f-0a1b2c3d4e5f', name: 'Acme', is_active: true },
      { id: '4a2b8e8e-1a2b-4c3d-9e8f-0a1b2c3d4e5f', name: 'Globex', is_active: true },
      ...(current && !current.is_active ? [{ id: current.id, name: current.name, is_active: false }] : []),
    ],
  }),
}));

global.fetch = vi.fn();

const base = {
  role: 'client' as const,
  company_id: ACME, company: { id: ACME, name: 'Acme', slug: 'acme', is_active: true },
  first_name: 'Ada',
  last_name: null,
  job_title: null,
  must_change_password: false,
  created_at: '2026-09-15T10:00:00Z',
  updated_at: '2026-09-15T10:00:00Z',
};
const people: User[] = [
  { ...base, id: '1', email: 'ada@acme.example.com', is_active: true },
  { ...base, id: '2', email: 'gone@acme.example.com', is_active: false },
];

const routeFetch = (overrides: (url: string, options?: any) => any = () => undefined) =>
  (global.fetch as any).mockImplementation((url: string, options?: any) =>
    Promise.resolve(overrides(url, options) ?? { ok: true, json: async () => people }));

const patches = () =>
  (global.fetch as any).mock.calls.filter(([, o]: any[]) => o?.method === 'PATCH').map(([url, o]: any[]) => [url, JSON.parse(o.body)]);

beforeEach(() => {
  vi.clearAllMocks();
  routeFetch();
});

async function openEdit(ui: ReturnType<typeof userEvent.setup>) {
  render(<UserManagement currentUserId="9" />);
  await ui.click(await screen.findByRole('button', { name: 'Edit ada@acme.example.com' }));
  return screen.getByRole('dialog', { name: 'Edit user' });
}

describe('UserManagement: Edit user', () => {
  it('saves changed details, closes and announces it', async () => {
    const ui = userEvent.setup();
    await openEdit(ui);
    await ui.type(screen.getByLabelText('Job title'), 'Engineer');
    await ui.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(await screen.findByRole('status')).toHaveTextContent('Saved changes to ada@acme.example.com');
    expect(patches()).toEqual([['/api/users/1', { job_title: 'Engineer' }]]);
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('announces the new sign-in email after a confirmed change', async () => {
    const ui = userEvent.setup();
    await openEdit(ui);
    await ui.clear(screen.getByLabelText('Email'));
    await ui.type(screen.getByLabelText('Email'), 'ada@new.example.com');
    await ui.click(screen.getByRole('button', { name: 'Save changes' }));
    await ui.click(screen.getByRole('button', { name: 'Change email and save' }));

    expect(await screen.findByRole('status')).toHaveTextContent(
      'Saved ada@acme.example.com. They now sign in with ada@new.example.com.',
    );
  });

  it('keeps the dialog open with the reason when the save is refused', async () => {
    const ui = userEvent.setup();
    const message = 'Another account already uses that email';
    routeFetch((_url, o) => (o?.method === 'PATCH' ? { ok: false, json: async () => ({ error: message }) } : undefined));
    const dialog = await openEdit(ui);
    await ui.type(screen.getByLabelText('Job title'), 'Engineer');
    await ui.click(screen.getByRole('button', { name: 'Save changes' }));

    await waitFor(() => expect(dialog).toHaveTextContent(message));
    expect(screen.getByRole('dialog', { name: 'Edit user' })).toBeInTheDocument();
  });

  it('Cancel closes the dialog without saving', async () => {
    const ui = userEvent.setup();
    await openEdit(ui);
    await ui.click(screen.getByRole('button', { name: 'Cancel' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(patches()).toEqual([]);
  });
});

describe('UserManagement: stale errors', () => {
  it('opens Edit without the error an earlier action left behind', async () => {
    const ui = userEvent.setup();
    routeFetch((_url, o) => (o?.method === 'PATCH' ? { ok: false } : undefined));
    render(<UserManagement currentUserId="9" />);
    await ui.click(await screen.findByRole('button', { name: 'Reactivate gone@acme.example.com' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Failed to reactivate user');

    await ui.click(screen.getByRole('button', { name: 'Edit ada@acme.example.com' }));
    expect(screen.getByRole('dialog', { name: 'Edit user' })).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});

describe('UserManagement: Reactivate', () => {
  it('reactivates an inactive user and announces it', async () => {
    const ui = userEvent.setup();
    render(<UserManagement currentUserId="9" />);
    await ui.click(await screen.findByRole('button', { name: 'Reactivate gone@acme.example.com' }));

    expect(await screen.findByRole('status')).toHaveTextContent('Reactivated gone@acme.example.com');
    expect(patches()).toEqual([['/api/users/2', { is_active: true }]]);
  });

  it('shows the error when reactivating fails', async () => {
    const ui = userEvent.setup();
    routeFetch((_url, o) => (o?.method === 'PATCH' ? { ok: false } : undefined));
    render(<UserManagement currentUserId="9" />);
    await ui.click(await screen.findByRole('button', { name: 'Reactivate gone@acme.example.com' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Failed to reactivate user');
  });
});
