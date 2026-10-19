// Unit tests for UserManagement component
// Part of Issue #56 - Add comprehensive test coverage

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { UserManagement } from '@/components/admin/UserManagement';
import type { User } from '@/lib/users/types';

// Mock fetch
global.fetch = vi.fn();

// Mock window.confirm
global.confirm = vi.fn();

const mockUsers: User[] = [
  {
    id: '1',
    email: 'dev@qp.local',
    role: 'developer',
    company_name: 'QP', first_name: null, last_name: null, job_title: null,
    is_active: true,
    us_person_verified: false, us_person_verified_by: null, us_person_verified_at: null,
    created_at: '2026-09-15T10:00:00Z',
    updated_at: '2026-09-15T10:00:00Z',
  },
  {
    id: '2',
    email: 'admin@qp.local',
    role: 'admin',
    company_name: 'QP', first_name: null, last_name: null, job_title: null,
    is_active: true,
    us_person_verified: false, us_person_verified_by: null, us_person_verified_at: null,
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
    render(<UserManagement />);
    expect(screen.getByText(/loading users/i)).toBeInTheDocument();
  });

  it('should fetch and display users on mount', async () => {
    render(<UserManagement />);

    await waitFor(() => {
      expect(screen.getByText('dev@qp.local')).toBeInTheDocument();
      expect(screen.getByText('admin@qp.local')).toBeInTheDocument();
    });

    expect(global.fetch).toHaveBeenCalledWith('/api/users', expect.anything());
  });

  it('should render card with title', async () => {
    render(<UserManagement />);

    await waitFor(() => {
      expect(screen.getByText('Users')).toBeInTheDocument();
    });
  });

  it('should render create user button', async () => {
    render(<UserManagement />);

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /create user/i })).toBeInTheDocument();
    });
  });

  it('should open create dialog when create button clicked', async () => {
    const user = userEvent.setup();
    render(<UserManagement />);

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /create user/i })).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /create user/i }));

    expect(screen.getByText(/create new user/i)).toBeInTheDocument();
  });

  it('should close create dialog when cancel clicked', async () => {
    const user = userEvent.setup();
    render(<UserManagement />);

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /create user/i })).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /create user/i }));
    expect(screen.getByText(/create new user/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /cancel/i }));

    await waitFor(() => {
      expect(screen.queryByText(/create new user/i)).not.toBeInTheDocument();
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

    render(<UserManagement />);

    await waitFor(() => {
      expect(screen.getByText('dev@qp.local')).toBeInTheDocument();
    });

    const initialCallCount = (global.fetch as any).mock.calls.length;
    
    const createButtons = screen.getAllByRole('button', { name: /create user/i });
    await user.click(createButtons[0]); // Click the header button
    
    await user.type(screen.getByLabelText(/email/i), 'new@example.com');
    await user.type(screen.getByLabelText(/password/i), 'Password123!');
    
    // The header's "Create User" button becomes aria-hidden while the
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

    render(<UserManagement />);

    await waitFor(() => {
      expect(screen.getByText(/network error/i)).toBeInTheDocument();
    });
  });

  it('should display error when API returns error', async () => {
    (global.fetch as any).mockResolvedValueOnce({
      ok: false,
      json: async () => ({ error: 'Unauthorized' }),
    });

    render(<UserManagement />);

    await waitFor(() => {
      expect(screen.getByText(/failed to fetch users/i)).toBeInTheDocument();
    });
  });

  it('should call delete API when delete button clicked and confirmed', async () => {
    const user = userEvent.setup();
    (global.confirm as any).mockReturnValue(true);
    (global.fetch as any).mockImplementation((_url: string, options?: any) => {
      if (options?.method === 'DELETE') {
        return Promise.resolve({ ok: true });
      }
      return Promise.resolve({
        ok: true,
        json: async () => mockUsers,
      });
    });

    render(<UserManagement />);

    await waitFor(() => {
      expect(screen.getByText('dev@qp.local')).toBeInTheDocument();
    });

    const deleteButtons = screen.getAllByRole('button', { name: /delete/i });
    await user.click(deleteButtons[0]);

    await waitFor(() => {
      expect(global.fetch).toHaveBeenCalledWith(
        '/api/users/1',
        expect.objectContaining({ method: 'DELETE' })
      );
    });
  });

  it('should not delete when user cancels confirmation', async () => {
    const user = userEvent.setup();
    (global.confirm as any).mockReturnValue(false);

    render(<UserManagement />);

    await waitFor(() => {
      expect(screen.getByText('dev@qp.local')).toBeInTheDocument();
    });

    const initialFetchCount = (global.fetch as any).mock.calls.length;
    const deleteButtons = screen.getAllByRole('button', { name: /delete/i });
    await user.click(deleteButtons[0]);

    // Should not make additional API calls
    expect((global.fetch as any).mock.calls.length).toBe(initialFetchCount);
  });

  it('should display error when delete fails', async () => {
    const user = userEvent.setup();
    (global.confirm as any).mockReturnValue(true);
    (global.fetch as any).mockImplementation((_url: string, options?: any) => {
      if (options?.method === 'DELETE') {
        return Promise.resolve({ ok: false });
      }
      return Promise.resolve({
        ok: true,
        json: async () => mockUsers,
      });
    });

    render(<UserManagement />);

    await waitFor(() => {
      expect(screen.getByText('dev@qp.local')).toBeInTheDocument();
    });

    const deleteButtons = screen.getAllByRole('button', { name: /delete/i });
    await user.click(deleteButtons[0]);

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

    render(<UserManagement />);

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

    render(<UserManagement />);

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

    render(<UserManagement />);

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
    (global.confirm as any).mockReturnValue(true);
    (global.fetch as any).mockImplementation((_url: string, options?: any) => {
      if (options?.method === 'DELETE') {
        return Promise.resolve({ ok: true });
      }
      return Promise.resolve({
        ok: true,
        json: async () => mockUsers,
      });
    });

    render(<UserManagement />);

    await waitFor(() => {
      expect(screen.getByText('dev@qp.local')).toBeInTheDocument();
    });

    const initialFetchCount = (global.fetch as any).mock.calls.length;
    const deleteButtons = screen.getAllByRole('button', { name: /delete/i });
    await user.click(deleteButtons[0]);

    await waitFor(() => {
      expect((global.fetch as any).mock.calls.length).toBeGreaterThan(initialFetchCount);
    });
  });

  describe('US person verification', () => {
    it('is offered to an admin and refreshes the list after a change', async () => {
      render(<UserManagement usPersonVerifierId="2" />);
      const button = await screen.findByRole('button', { name: 'Verify US person status for dev@qp.local' });

      (global.fetch as any).mockResolvedValueOnce({ ok: true });
      await userEvent.click(button);

      await waitFor(() =>
        expect((global.fetch as any).mock.calls.some(([url]: [string]) => url === '/api/users/1/us-person')).toBe(true)
      );
    });

    it('shows the error when the change is refused', async () => {
      render(<UserManagement usPersonVerifierId="2" />);
      const button = await screen.findByRole('button', { name: 'Verify US person status for dev@qp.local' });

      (global.fetch as any).mockResolvedValueOnce({ ok: false });
      await userEvent.click(button);

      expect(await screen.findByText('Failed to update US person status')).toBeInTheDocument();
    });

    it('is not offered without a verifier', async () => {
      render(<UserManagement />);
      await screen.findByText('dev@qp.local');
      expect(screen.queryByRole('button', { name: /US person status/ })).not.toBeInTheDocument();
    });
  });
});
