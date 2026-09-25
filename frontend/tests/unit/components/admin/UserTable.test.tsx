// Unit tests for UserTable component
// Part of Issue #56 - Add comprehensive test coverage

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { UserTable } from '@/components/admin/UserTable';
import type { User } from '@/lib/users/types';

describe('UserTable', () => {
  const mockOnDeactivate = vi.fn();
  const mockOnDelete = vi.fn();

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
    {
      id: '3',
      email: 'client@example.com',
      role: 'client',
      company_name: 'Example Corp', first_name: null, last_name: null, job_title: null,
      is_active: false,
      us_person_verified: false, us_person_verified_by: null, us_person_verified_at: null,
      created_at: '2026-09-15T12:00:00Z',
      updated_at: '2026-09-15T12:00:00Z',
    },
  ];

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should render table headers', () => {
    render(<UserTable users={[]} onDeactivate={mockOnDeactivate} onDelete={mockOnDelete} />);

    expect(screen.getByText('Email')).toBeInTheDocument();
    expect(screen.getByText('Role')).toBeInTheDocument();
    expect(screen.getByText('Company')).toBeInTheDocument();
    expect(screen.getByText('Status')).toBeInTheDocument();
    expect(screen.getByText('Actions')).toBeInTheDocument();
  });

  it('should render empty state when no users', () => {
    render(<UserTable users={[]} onDeactivate={mockOnDeactivate} onDelete={mockOnDelete} />);

    expect(screen.getByText(/no users found/i)).toBeInTheDocument();
  });

  it('should render all users', () => {
    render(<UserTable users={mockUsers} onDeactivate={mockOnDeactivate} onDelete={mockOnDelete} />);

    expect(screen.getByText('dev@qp.local')).toBeInTheDocument();
    expect(screen.getByText('admin@qp.local')).toBeInTheDocument();
    expect(screen.getByText('client@example.com')).toBeInTheDocument();
  });

  it('should display role badges with correct colors', () => {
    render(<UserTable users={mockUsers} onDeactivate={mockOnDeactivate} onDelete={mockOnDelete} />);

    const developerBadge = screen.getByText('developer');
    const adminBadge = screen.getByText('admin');
    const clientBadge = screen.getByText('client');

    expect(developerBadge).toHaveClass('bg-purple-100');
    expect(adminBadge).toHaveClass('bg-blue-100');
    expect(clientBadge).toHaveClass('bg-green-100');
  });

  it('should display active status correctly', () => {
    render(<UserTable users={mockUsers} onDeactivate={mockOnDeactivate} onDelete={mockOnDelete} />);

    const activeStatuses = screen.getAllByText('Active');
    expect(activeStatuses).toHaveLength(2);

    const inactiveStatus = screen.getByText('Inactive');
    expect(inactiveStatus).toBeInTheDocument();
  });

  it('should display company names', () => {
    render(<UserTable users={mockUsers} onDeactivate={mockOnDeactivate} onDelete={mockOnDelete} />);

    expect(screen.getAllByText('QP')).toHaveLength(2);
    expect(screen.getByText('Example Corp')).toBeInTheDocument();
  });

  it('should render deactivate button for active users', () => {
    render(<UserTable users={mockUsers} onDeactivate={mockOnDeactivate} onDelete={mockOnDelete} />);

    const deactivateButtons = screen.getAllByRole('button', { name: /deactivate/i });
    expect(deactivateButtons).toHaveLength(2); // Only for active users
  });

  it('should not render deactivate button for inactive users', () => {
    const inactiveUsers: User[] = [
      {
        id: '1',
        email: 'inactive@example.com',
        role: 'client',
        company_name: 'Test', first_name: null, last_name: null, job_title: null,
        is_active: false,
        us_person_verified: false, us_person_verified_by: null, us_person_verified_at: null,
        created_at: '2026-09-15T10:00:00Z',
        updated_at: '2026-09-15T10:00:00Z',
      },
    ];

    render(<UserTable users={inactiveUsers} onDeactivate={mockOnDeactivate} onDelete={mockOnDelete} />);

    expect(screen.queryByRole('button', { name: /deactivate/i })).not.toBeInTheDocument();
  });

  it('should render delete button for all users', () => {
    render(<UserTable users={mockUsers} onDeactivate={mockOnDeactivate} onDelete={mockOnDelete} />);

    const deleteButtons = screen.getAllByRole('button', { name: /delete/i });
    expect(deleteButtons).toHaveLength(3); // All users
  });

  it('should call onDeactivate when deactivate button is clicked', async () => {
    const user = userEvent.setup();
    render(<UserTable users={mockUsers} onDeactivate={mockOnDeactivate} onDelete={mockOnDelete} />);

    const deactivateButtons = screen.getAllByRole('button', { name: /deactivate/i });
    await user.click(deactivateButtons[0]);

    expect(mockOnDeactivate).toHaveBeenCalledWith('1');
  });

  it('should call onDelete when delete button is clicked', async () => {
    const user = userEvent.setup();
    render(<UserTable users={mockUsers} onDeactivate={mockOnDeactivate} onDelete={mockOnDelete} />);

    const deleteButtons = screen.getAllByRole('button', { name: /delete/i });
    await user.click(deleteButtons[0]);

    expect(mockOnDelete).toHaveBeenCalledWith('1');
  });

  it('should handle users without company name', () => {
    const usersWithoutCompany: User[] = [
      {
        id: '1',
        email: 'nocompany@example.com',
        role: 'client',
        company_name: null, first_name: null, last_name: null, job_title: null,
        is_active: true,
        us_person_verified: false, us_person_verified_by: null, us_person_verified_at: null,
        created_at: '2026-09-15T10:00:00Z',
        updated_at: '2026-09-15T10:00:00Z',
      },
    ];

    render(<UserTable users={usersWithoutCompany} onDeactivate={mockOnDeactivate} onDelete={mockOnDelete} />);

    expect(screen.getByText('nocompany@example.com')).toBeInTheDocument();
    expect(screen.getByText('-')).toBeInTheDocument(); // Empty company placeholder
  });

  it('should render correct number of table rows', () => {
    const { container } = render(
      <UserTable users={mockUsers} onDeactivate={mockOnDeactivate} onDelete={mockOnDelete} />
    );

    const rows = container.querySelectorAll('tbody tr');
    expect(rows).toHaveLength(3);
  });

  describe('US person status', () => {
    const users = [
      { ...mockUsers[1], us_person_verified: true },
      { ...mockUsers[2], us_person_verified: false },
    ] as User[];

    it('shows each user\'s status without controls for non-admins', () => {
      render(<UserTable users={users} onDeactivate={mockOnDeactivate} onDelete={mockOnDelete} />);
      expect(screen.getByRole('columnheader', { name: 'US person' })).toBeInTheDocument();
      expect(screen.getByText('Verified')).toBeInTheDocument();
      expect(screen.getByText('Not verified')).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: /US person status/ })).not.toBeInTheDocument();
    });

    it('lets an admin verify or revoke others, but not themselves', async () => {
      const onSetUsPerson = vi.fn();
      render(
        <UserTable users={users} onDeactivate={mockOnDeactivate} onDelete={mockOnDelete} onSetUsPerson={onSetUsPerson} usPersonVerifierId="2" />
      );

      expect(screen.queryByRole('button', { name: /status for admin@qp.local/ })).not.toBeInTheDocument();
      await userEvent.click(screen.getByRole('button', { name: 'Verify US person status for client@example.com' }));
      expect(onSetUsPerson).toHaveBeenCalledWith('3', true);
    });

    it('offers revocation for a verified user', async () => {
      const onSetUsPerson = vi.fn();
      render(<UserTable users={users} onDeactivate={mockOnDeactivate} onDelete={mockOnDelete} onSetUsPerson={onSetUsPerson} usPersonVerifierId="9" />);
      await userEvent.click(screen.getByRole('button', { name: 'Revoke US person status for admin@qp.local' }));
      expect(onSetUsPerson).toHaveBeenCalledWith('2', false);
    });
  });
});
