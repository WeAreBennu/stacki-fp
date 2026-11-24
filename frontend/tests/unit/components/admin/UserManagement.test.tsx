// Unit tests for UserManagement component
// Part of Issue #56 - Add comprehensive test coverage

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { UserManagement } from '@/components/admin/UserManagement';
import type { User } from '@/lib/users/types';

vi.mock('@/components/admin/useCompanyOptions', () => ({
  useCompanyOptions: () => ({ options: [{ id: '3f1f8e8e-1a2b-4c3d-9e8f-0a1b2c3d4e5f', name: 'Acme Corp', is_active: true }] }),
}));

// Mock fetch
global.fetch = vi.fn();


const mockUsers: User[] = [
  {
    id: '1',
    email: 'dev@qp.local',
    role: 'developer',
    company_id: 'co-qp', company: { id: 'co-qp', name: 'QP', slug: 'qp', is_active: true }, first_name: null, last_name: null, job_title: null,
    is_active: true,
    must_change_password: false,
    created_at: '2026-09-15T10:00:00Z',
    updated_at: '2026-09-15T10:00:00Z',
  },
  {
    id: '2',
    email: 'admin@qp.local',
    role: 'admin',
    company_id: 'co-qp', company: { id: 'co-qp', name: 'QP', slug: 'qp', is_active: true }, first_name: null, last_name: null, job_title: null,
    is_active: true,
    must_change_password: false,
    created_at: '2026-09-15T11:00:00Z',
    updated_at: '2026-09-15T11:00:00Z',
  },
];

describe('UserManagement', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    (global.fetch as any).mockResolvedValue({
      ok: true,
      json: async () => mockUsers,
    });
  });

  it('should render loading state initially', () => {
    render(<UserManagement mode="email_link" />);
    expect(screen.getByText(/loading users/i)).toBeInTheDocument();
  });

  it('should fetch and display users on mount', async () => {
    render(<UserManagement mode="email_link" />);

    await waitFor(() => {
      expect(screen.getByText('dev@qp.local')).toBeInTheDocument();
      expect(screen.getByText('admin@qp.local')).toBeInTheDocument();
    });

    expect(global.fetch).toHaveBeenCalledWith('/api/users', expect.anything());
  });

  it('should render card with title', async () => {
    render(<UserManagement mode="email_link" />);

    await waitFor(() => {
      expect(screen.getByText('Users')).toBeInTheDocument();
    });
  });

  it('should render create user button', async () => {
    render(<UserManagement mode="email_link" />);

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /create user/i })).toBeInTheDocument();
    });
  });

  it('should open create dialog when create button clicked', async () => {
    const user = userEvent.setup();
    render(<UserManagement mode="email_link" />);

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /create user/i })).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /create user/i }));

    expect(screen.getByRole('dialog', { name: 'Create user' })).toBeInTheDocument();
  });

  it('should close create dialog when cancel clicked', async () => {
    const user = userEvent.setup();
    render(<UserManagement mode="email_link" />);

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /create user/i })).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /create user/i }));
    expect(screen.getByRole('dialog', { name: 'Create user' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /cancel/i }));

    await waitFor(() => {
      expect(screen.queryByRole('dialog', { name: 'Create user' })).not.toBeInTheDocument();
    });
  });

  it('should refresh users after successful creation', async () => {
    const user = userEvent.setup();
    (global.fetch as any).mockImplementation((url: string, options?: any) => {
      if (url === '/api/users' && options?.method === 'POST') {
        return Promise.resolve({
          ok: true,
          json: async () => ({ id: '3', email: 'new@example.com' }),
        });
      }
      return Promise.resolve({
        ok: true,
        json: async () => mockUsers,
      });
    });

    render(<UserManagement mode="email_link" />);

    await waitFor(() => {
      expect(screen.getByText('dev@qp.local')).toBeInTheDocument();
    });

    const initialCallCount = (global.fetch as any).mock.calls.length;
    
    const createButtons = screen.getAllByRole('button', { name: /create user/i });
    await user.click(createButtons[0]); // Click the header button
    
    await user.type(screen.getByLabelText(/email/i), 'new@example.com');
    await user.selectOptions(screen.getByLabelText(/company/i), 'Acme Corp');
    
    // The header's "Create user" button becomes aria-hidden while the
    // Radix dialog is open (background content is correctly hidden from
    // assistive tech), so only the dialog's own submit button remains
    // accessible here.
    const submitButtons = screen.getAllByRole('button', { name: /create user/i });
    await user.click(submitButtons[0]);

    await waitFor(() => {
      // Should have made POST + refresh GET
      expect((global.fetch as any).mock.calls.length).toBeGreaterThan(initialCallCount);
    }, { timeout: 2000 });
  });

  it('should display error when fetch fails', async () => {
    (global.fetch as any).mockRejectedValueOnce(new Error('Network error'));

    render(<UserManagement mode="email_link" />);

    await waitFor(() => {
      expect(screen.getByText(/network error/i)).toBeInTheDocument();
    });
  });

  it('should display error when API returns error', async () => {
    (global.fetch as any).mockResolvedValueOnce({
      ok: false,
      json: async () => ({ error: 'Unauthorized' }),
    });

    render(<UserManagement mode="email_link" />);

    await waitFor(() => {
      expect(screen.getByText(/failed to fetch users/i)).toBeInTheDocument();
    });
  });

  it('should call delete API when delete button clicked and confirmed', async () => {
    const user = userEvent.setup();
        (global.fetch as any).mockImplementation((_url: string, options?: any) => {
      if (options?.method === 'DELETE') {
        return Promise.resolve({ ok: true });
      }
      return Promise.resolve({
        ok: true,
        json: async () => mockUsers,
      });
    });

    render(<UserManagement mode="email_link" />);

    await waitFor(() => {
      expect(screen.getByText('dev@qp.local')).toBeInTheDocument();
    });

    const deleteButtons = screen.getAllByRole('button', { name: /delete/i });
    await user.click(deleteButtons[0]);
    await user.click(await screen.findByRole('button', { name: 'Delete user' }));

    await waitFor(() => {
      expect(global.fetch).toHaveBeenCalledWith(
        '/api/users/1',
        expect.objectContaining({ method: 'DELETE' })
      );
    });
  });

  it('should not delete when user cancels confirmation', async () => {
    const user = userEvent.setup();
    
    render(<UserManagement mode="email_link" />);

    await waitFor(() => {
      expect(screen.getByText('dev@qp.local')).toBeInTheDocument();
    });

    const initialFetchCount = (global.fetch as any).mock.calls.length;
    const deleteButtons = screen.getAllByRole('button', { name: /delete/i });
    await user.click(deleteButtons[0]);
    await user.click(await screen.findByRole('button', { name: 'Cancel' }));

    // Should not make additional API calls
    expect((global.fetch as any).mock.calls.length).toBe(initialFetchCount);
  });

  it('should display error when delete fails', async () => {
    const user = userEvent.setup();
        (global.fetch as any).mockImplementation((_url: string, options?: any) => {
      if (options?.method === 'DELETE') {
        return Promise.resolve({ ok: false });
      }
      return Promise.resolve({
        ok: true,
        json: async () => mockUsers,
      });
    });

    render(<UserManagement mode="email_link" />);

    await waitFor(() => {
      expect(screen.getByText('dev@qp.local')).toBeInTheDocument();
    });

    const deleteButtons = screen.getAllByRole('button', { name: /delete/i });
    await user.click(deleteButtons[0]);
    await user.click(await screen.findByRole('button', { name: 'Delete user' }));

    await waitFor(() => {
      expect(screen.getByText(/failed to delete user/i)).toBeInTheDocument();
    });
  });

  it('should call deactivate API when deactivate button clicked', async () => {
    const user = userEvent.setup();
    (global.fetch as any).mockImplementation((url: string, _options?: any) => {
      if (url.includes('/deactivate')) {
        return Promise.resolve({ ok: true });
      }
      return Promise.resolve({
        ok: true,
        json: async () => mockUsers,
      });
    });

    render(<UserManagement mode="email_link" />);

    await waitFor(() => {
      expect(screen.getByText('dev@qp.local')).toBeInTheDocument();
    });

    const deactivateButtons = screen.getAllByRole('button', { name: /deactivate/i });
    await user.click(deactivateButtons[0]);

    await waitFor(() => {
      expect(global.fetch).toHaveBeenCalledWith(
        '/api/users/1/deactivate',
        expect.objectContaining({ method: 'POST' })
      );
    });
  });

  it('should display error when deactivate fails', async () => {
    const user = userEvent.setup();
    (global.fetch as any).mockImplementation((url: string, _options?: any) => {
      if (url.includes('/deactivate')) {
        return Promise.resolve({ ok: false });
      }
      return Promise.resolve({
        ok: true,
        json: async () => mockUsers,
      });
    });

    render(<UserManagement mode="email_link" />);

    await waitFor(() => {
      expect(screen.getByText('dev@qp.local')).toBeInTheDocument();
    });

    const deactivateButtons = screen.getAllByRole('button', { name: /deactivate/i });
    await user.click(deactivateButtons[0]);

    await waitFor(() => {
      expect(screen.getByText(/failed to deactivate user/i)).toBeInTheDocument();
    });
  });

  it('should refresh users after successful deactivation', async () => {
    const user = userEvent.setup();
    (global.fetch as any).mockImplementation((url: string, _options?: any) => {
      if (url.includes('/deactivate')) {
        return Promise.resolve({ ok: true });
      }
      return Promise.resolve({
        ok: true,
        json: async () => mockUsers,
      });
    });

    render(<UserManagement mode="email_link" />);

    await waitFor(() => {
      expect(screen.getByText('dev@qp.local')).toBeInTheDocument();
    });

    const initialFetchCount = (global.fetch as any).mock.calls.length;
    const deactivateButtons = screen.getAllByRole('button', { name: /deactivate/i });
    await user.click(deactivateButtons[0]);

    await waitFor(() => {
      expect((global.fetch as any).mock.calls.length).toBeGreaterThan(initialFetchCount);
    });
  });

  it('should refresh users after successful deletion', async () => {
    const user = userEvent.setup();
        (global.fetch as any).mockImplementation((_url: string, options?: any) => {
      if (options?.method === 'DELETE') {
        return Promise.resolve({ ok: true });
      }
      return Promise.resolve({
        ok: true,
        json: async () => mockUsers,
      });
    });

    render(<UserManagement mode="email_link" />);

    await waitFor(() => {
      expect(screen.getByText('dev@qp.local')).toBeInTheDocument();
    });

    const initialFetchCount = (global.fetch as any).mock.calls.length;
    const deleteButtons = screen.getAllByRole('button', { name: /delete/i });
    await user.click(deleteButtons[0]);
    await user.click(await screen.findByRole('button', { name: 'Delete user' }));

    await waitFor(() => {
      expect((global.fetch as any).mock.calls.length).toBeGreaterThan(initialFetchCount);
    });
  });
});

describe('UserManagement traveler page', () => {
  const people: User[] = [
    { ...mockUsers[0], first_name: 'Dana', last_name: 'Dev' },
    mockUsers[1],
    { ...mockUsers[1], id: '3', email: 'gone@example.com', role: 'client', is_active: false, company_id: null, company: null },
  ];

  const routeFetch = (overrides: (url: string, options?: any) => any = () => undefined) =>
    (global.fetch as any).mockImplementation((url: string, options?: any) =>
      Promise.resolve(overrides(url, options) ?? { ok: true, json: async () => people }));

  beforeEach(() => {
    vi.clearAllMocks();
    routeFetch();
  });

  it('heads the page "Users" with account and active counts', async () => {
    render(<UserManagement currentUserId="2" mode="email_link" />);
    expect(screen.getByRole('heading', { level: 1, name: 'Users' })).toBeInTheDocument();
    expect(await screen.findByText('3 accounts · 2 active')).toBeInTheDocument();
  });

  it('shows names under emails and marks your own row without Delete or Deactivate', async () => {
    render(<UserManagement currentUserId="2" mode="email_link" />);
    await screen.findByText('admin@qp.local');

    expect(screen.getByText('Dana Dev')).toBeInTheDocument();
    const own = screen.getByText('admin@qp.local').closest('tr')!;
    expect(own).toHaveTextContent('You');
    expect(own).toHaveTextContent('This is you');
    expect(own.querySelectorAll('button')).toHaveLength(0);
    expect(screen.getByRole('button', { name: 'Delete dev@qp.local' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Delete admin@qp.local' })).not.toBeInTheDocument();
  });

  it('asks in a dialog before deleting; Cancel deletes nothing', async () => {
    const user = userEvent.setup();
    render(<UserManagement currentUserId="2" mode="email_link" />);
    await user.click(await screen.findByRole('button', { name: 'Delete dev@qp.local' }));

    const dialog = screen.getByRole('dialog', { name: 'Delete this user?' });
    expect(dialog).toHaveTextContent('dev@qp.local will be removed with their sign-in. This cannot be undone.');
    await user.click(screen.getByRole('button', { name: 'Cancel' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect((global.fetch as any).mock.calls.some(([, o]: any[]) => o?.method === 'DELETE')).toBe(false);
  });

  it('deletes after confirming and announces it', async () => {
    const user = userEvent.setup();
    routeFetch((_url, options) => (options?.method === 'DELETE' ? { ok: true } : undefined));
    render(<UserManagement currentUserId="2" mode="email_link" />);
    await user.click(await screen.findByRole('button', { name: 'Delete dev@qp.local' }));
    await user.click(screen.getByRole('button', { name: 'Delete user' }));

    expect(await screen.findByRole('status')).toHaveTextContent('Deleted dev@qp.local');
    expect(global.fetch).toHaveBeenCalledWith('/api/users/1', expect.objectContaining({ method: 'DELETE' }));
  });

  it("shows the server's reason when a delete is refused", async () => {
    const user = userEvent.setup();
    routeFetch((_url, options) =>
      options?.method === 'DELETE'
        ? { ok: false, json: async () => ({ error: "You can't delete your own account" }) }
        : undefined);
    render(<UserManagement mode="email_link" />);
    await user.click(await screen.findByRole('button', { name: 'Delete admin@qp.local' }));
    await user.click(screen.getByRole('button', { name: 'Delete user' }));

    expect(await screen.findByRole('alert')).toHaveTextContent("You can't delete your own account");
  });

  it('announces a deactivation, naming the account', async () => {
    const user = userEvent.setup();
    routeFetch((url) => (url.endsWith('/deactivate') ? { ok: true } : undefined));
    render(<UserManagement currentUserId="2" mode="email_link" />);
    await user.click(await screen.findByRole('button', { name: 'Deactivate dev@qp.local' }));
    expect(await screen.findByRole('status')).toHaveTextContent('Deactivated dev@qp.local');
  });

  it('announces a newly created user', async () => {
    const user = userEvent.setup();
    routeFetch((url, options) =>
      url === '/api/users' && options?.method === 'POST' ? { ok: true, json: async () => ({ id: '9' }) } : undefined);
    render(<UserManagement currentUserId="2" mode="email_link" />);
    await user.click(await screen.findByRole('button', { name: 'Create user' }));

    await user.type(screen.getByLabelText('Email'), 'new@acme.example.com');
    await user.selectOptions(screen.getByLabelText(/^Company/), 'Acme Corp');
    await user.click(screen.getByRole('button', { name: 'Create user' }));

    expect(await screen.findByRole('status')).toHaveTextContent('Created new@acme.example.com. An invite email is on its way.');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('changes a role from the table and announces it', async () => {
    const user = userEvent.setup();
    routeFetch((_url, options) => (options?.method === 'PATCH' ? { ok: true, json: async () => ({}) } : undefined));
    render(<UserManagement currentUserId="2" mode="email_link" />);

    await user.selectOptions(await screen.findByRole('combobox', { name: 'Change role for gone@example.com' }), 'admin');

    expect(await screen.findByRole('status')).toHaveTextContent('gone@example.com is now admin');
    const patch = (global.fetch as any).mock.calls.find(([, o]: [string, any]) => o?.method === 'PATCH');
    expect(patch[0]).toBe('/api/users/3');
  });

  it('shows the error when a role change fails', async () => {
    const user = userEvent.setup();
    routeFetch((_url, options) =>
      options?.method === 'PATCH' ? { ok: false, json: async () => ({ error: 'Nope' }) } : undefined);
    render(<UserManagement currentUserId="2" mode="email_link" />);

    await user.selectOptions(await screen.findByRole('combobox', { name: 'Change role for gone@example.com' }), 'admin');

    expect(await screen.findByRole('alert')).toHaveTextContent('Nope');
  });

  it('announces a new staff account without mentioning an invite', async () => {
    const user = userEvent.setup();
    routeFetch((url, options) =>
      url === '/api/users' && options?.method === 'POST' ? { ok: true, json: async () => ({ id: '9' }) } : undefined);
    render(<UserManagement currentUserId="2" mode="email_link" />);
    await user.click(await screen.findByRole('button', { name: 'Create user' }));

    await user.type(screen.getByLabelText('Email'), 'ops@qp.local');
    await user.selectOptions(screen.getByLabelText('Role'), 'admin');
    await user.type(screen.getByLabelText('Password'), 'Str0ng!Password#');
    await user.click(screen.getByRole('button', { name: 'Create user' }));

    expect(await screen.findByRole('status')).toHaveTextContent(/^Created ops@qp\.local$/);
  });

  it('keeps the table on screen while it refreshes', async () => {
    const user = userEvent.setup();
    let release: (v: unknown) => void = () => {};
    routeFetch((url) => (url.endsWith('/deactivate') ? { ok: true } : undefined));
    render(<UserManagement currentUserId="2" mode="email_link" />);
    await screen.findByText('dev@qp.local');

    (global.fetch as any).mockImplementation((url: string) =>
      url.endsWith('/deactivate') ? Promise.resolve({ ok: true }) : new Promise((r) => { release = r; }));
    await user.click(screen.getByRole('button', { name: 'Deactivate dev@qp.local' }));

    expect(screen.queryByText('Loading users...')).not.toBeInTheDocument();
    expect(screen.getByText('dev@qp.local')).toBeInTheDocument();
    release({ ok: true, json: async () => people });
  });
});
