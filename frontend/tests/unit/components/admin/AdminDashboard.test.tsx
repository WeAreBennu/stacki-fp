// Unit tests for AdminDashboard component
// Part of Issue #14 - Create Admin Dashboard

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { AdminDashboard } from '@/components/admin/AdminDashboard';

// Mock fetch
global.fetch = vi.fn();

const mockUsers = [
  { id: '1', email: 'user1@example.com', is_active: true },
  { id: '2', email: 'user2@example.com', is_active: true },
  { id: '3', email: 'user3@example.com', is_active: false },
];

describe('AdminDashboard', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should render loading state initially', () => {
    (global.fetch as any).mockImplementation(
      () => new Promise(() => {}) // Never resolves
    );

    render(<AdminDashboard />);
    expect(screen.getByText(/loading dashboard/i)).toBeInTheDocument();
  });

  it('should fetch and display dashboard stats', async () => {
    (global.fetch as any).mockImplementation((url: string) => {
      if (url === '/api/users') {
        return Promise.resolve({
          ok: true,
          json: async () => mockUsers,
        });
      }
      if (url === '/api/health') {
        return Promise.resolve({
          ok: true,
          json: async () => ({ status: 'healthy' }),
        });
      }
      return Promise.reject(new Error('Unknown URL'));
    });

    render(<AdminDashboard />);

    await waitFor(() => {
      expect(screen.getByText('Admin Dashboard')).toBeInTheDocument();
    });

    expect(screen.getByText('3')).toBeInTheDocument(); // Total users
    expect(screen.getByText('2')).toBeInTheDocument(); // Active users
  });

  it('should display health status as healthy', async () => {
    (global.fetch as any).mockImplementation((url: string) => {
      if (url === '/api/users') {
        return Promise.resolve({
          ok: true,
          json: async () => mockUsers,
        });
      }
      if (url === '/api/health') {
        return Promise.resolve({
          ok: true,
          json: async () => ({ status: 'healthy' }),
        });
      }
      return Promise.reject(new Error('Unknown URL'));
    });

    render(<AdminDashboard />);

    await waitFor(() => {
      expect(screen.getByText(/system: healthy/i)).toBeInTheDocument();
    });
  });

  it('should display health status as degraded', async () => {
    (global.fetch as any).mockImplementation((url: string) => {
      if (url === '/api/users') {
        return Promise.resolve({
          ok: true,
          json: async () => mockUsers,
        });
      }
      if (url === '/api/health') {
        return Promise.resolve({
          ok: true,
          json: async () => ({ status: 'degraded' }),
        });
      }
      return Promise.reject(new Error('Unknown URL'));
    });

    render(<AdminDashboard />);

    await waitFor(() => {
      expect(screen.getByText(/system: degraded/i)).toBeInTheDocument();
    });
  });

  it('should display health status as unhealthy', async () => {
    (global.fetch as any).mockImplementation((url: string) => {
      if (url === '/api/users') {
        return Promise.resolve({
          ok: true,
          json: async () => mockUsers,
        });
      }
      if (url === '/api/health') {
        return Promise.resolve({
          ok: true,
          json: async () => ({ status: 'unhealthy' }),
        });
      }
      return Promise.reject(new Error('Unknown URL'));
    });

    render(<AdminDashboard />);

    await waitFor(() => {
      expect(screen.getByText(/system: unhealthy/i)).toBeInTheDocument();
    });
  });

  it('should display navigation links', async () => {
    (global.fetch as any).mockImplementation((url: string) => {
      if (url === '/api/users') {
        return Promise.resolve({
          ok: true,
          json: async () => mockUsers,
        });
      }
      if (url === '/api/health') {
        return Promise.resolve({
          ok: true,
          json: async () => ({ status: 'healthy' }),
        });
      }
      return Promise.reject(new Error('Unknown URL'));
    });

    render(<AdminDashboard />);

    await waitFor(() => {
      expect(screen.getByText('Dashboard')).toBeInTheDocument();
      expect(screen.getAllByText('Users').length).toBeGreaterThan(0);
      expect(screen.getAllByText('Submissions').length).toBeGreaterThan(0);
      expect(screen.getAllByText('Audit Log').length).toBeGreaterThan(0);
    });
  });

  it('should display quick actions', async () => {
    (global.fetch as any).mockImplementation((url: string) => {
      if (url === '/api/users') {
        return Promise.resolve({
          ok: true,
          json: async () => mockUsers,
        });
      }
      if (url === '/api/health') {
        return Promise.resolve({
          ok: true,
          json: async () => ({ status: 'healthy' }),
        });
      }
      return Promise.reject(new Error('Unknown URL'));
    });

    render(<AdminDashboard />);

    await waitFor(() => {
      expect(screen.getByText('Quick Actions')).toBeInTheDocument();
      expect(screen.getByText('Manage Users')).toBeInTheDocument();
      expect(screen.getByText('View Submissions')).toBeInTheDocument();
    });
  });

  it('should display error when fetch fails', async () => {
    (global.fetch as any).mockRejectedValue(new Error('Network error'));

    render(<AdminDashboard />);

    await waitFor(() => {
      expect(screen.getByText(/network error/i)).toBeInTheDocument();
    });
  });

  it('should display error when users API fails', async () => {
    (global.fetch as any).mockImplementation((url: string) => {
      if (url === '/api/users') {
        return Promise.resolve({
          ok: false,
        });
      }
      return Promise.reject(new Error('Unknown URL'));
    });

    render(<AdminDashboard />);

    await waitFor(() => {
      expect(screen.getByText(/failed to fetch users/i)).toBeInTheDocument();
    });
  });

  it('should count active users correctly', async () => {
    (global.fetch as any).mockImplementation((url: string) => {
      if (url === '/api/users') {
        return Promise.resolve({
          ok: true,
          json: async () => mockUsers,
        });
      }
      if (url === '/api/health') {
        return Promise.resolve({
          ok: true,
          json: async () => ({ status: 'healthy' }),
        });
      }
      return Promise.reject(new Error('Unknown URL'));
    });

    render(<AdminDashboard />);

    await waitFor(() => {
      // Find the "2" text which is the active users count
      expect(screen.getByText('2')).toBeInTheDocument();
      expect(screen.getByText('Currently active accounts')).toBeInTheDocument();
    });
  });

  it('should display zero submissions initially', async () => {
    (global.fetch as any).mockImplementation((url: string) => {
      if (url === '/api/users') {
        return Promise.resolve({
          ok: true,
          json: async () => mockUsers,
        });
      }
      if (url === '/api/health') {
        return Promise.resolve({
          ok: true,
          json: async () => ({ status: 'healthy' }),
        });
      }
      return Promise.reject(new Error('Unknown URL'));
    });

    render(<AdminDashboard />);

    await waitFor(() => {
      expect(screen.getByText('Total Submissions')).toBeInTheDocument();
      expect(screen.getByText('All form submissions')).toBeInTheDocument();
    });
  });

  it('should have links to admin pages', async () => {
    (global.fetch as any).mockImplementation((url: string) => {
      if (url === '/api/users') {
        return Promise.resolve({
          ok: true,
          json: async () => mockUsers,
        });
      }
      if (url === '/api/health') {
        return Promise.resolve({
          ok: true,
          json: async () => ({ status: 'healthy' }),
        });
      }
      return Promise.reject(new Error('Unknown URL'));
    });

    render(<AdminDashboard />);

    await waitFor(() => {
      const usersLink = screen.getAllByText('Users')[0].closest('a');
      expect(usersLink).toHaveAttribute('href', '/admin/users');

      const submissionsLink = screen.getAllByText('Submissions')[0].closest('a');
      expect(submissionsLink).toHaveAttribute('href', '/admin/submissions');

      const auditLink = screen.getAllByText('Audit Log')[0].closest('a');
      expect(auditLink).toHaveAttribute('href', '/admin/audit');
    });
  });
});
