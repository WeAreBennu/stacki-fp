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
  const mockOnRoleChange = vi.fn();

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
    {
      id: '3',
      email: 'client@example.com',
      role: 'client',
      company_id: 'co-example-corp', company: { id: 'co-example-corp', name: 'Example Corp', slug: 'example-corp', is_active: true }, first_name: null, last_name: null, job_title: null,
      is_active: false,
      must_change_password: false,
      created_at: '2026-09-15T12:00:00Z',
      updated_at: '2026-09-15T12:00:00Z',
    },
  ];

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should render table headers', () => {
    render(<UserTable users={mockUsers} onDeactivate={mockOnDeactivate} onDelete={mockOnDelete} onRoleChange={mockOnRoleChange} />);

    expect(screen.getByText('Account')).toBeInTheDocument();
    expect(screen.getByText('Role')).toBeInTheDocument();
    expect(screen.getByText('Company')).toBeInTheDocument();
    expect(screen.getByText('Status')).toBeInTheDocument();
    expect(screen.getByText('Actions')).toBeInTheDocument();
  });

  it('should render empty state when no users', () => {
    render(<UserTable users={[]} onDeactivate={mockOnDeactivate} onDelete={mockOnDelete} onRoleChange={mockOnRoleChange} />);

    expect(screen.getByText(/no users found/i)).toBeInTheDocument();
  });

  it('should render all users', () => {
    render(<UserTable users={mockUsers} onDeactivate={mockOnDeactivate} onDelete={mockOnDelete} onRoleChange={mockOnRoleChange} />);

    expect(screen.getByText('dev@qp.local')).toBeInTheDocument();
    expect(screen.getByText('admin@qp.local')).toBeInTheDocument();
    expect(screen.getByText('client@example.com')).toBeInTheDocument();
  });

  it('should show each role in its colour', () => {
    render(<UserTable users={mockUsers} onDeactivate={mockOnDeactivate} onDelete={mockOnDelete} onRoleChange={mockOnRoleChange} />);

    const developerBadge = screen.getByText('developer');
    const adminBadge = screen.getByText('admin');
    const clientBadge = screen.getByText('client');

    expect(developerBadge).toHaveClass('text-foreground');
    expect(adminBadge).toHaveClass('text-info');
    expect(clientBadge).toHaveClass('text-muted-foreground');
  });

  it('should display active status correctly', () => {
    render(<UserTable users={mockUsers} onDeactivate={mockOnDeactivate} onDelete={mockOnDelete} onRoleChange={mockOnRoleChange} />);

    const activeStatuses = screen.getAllByText('Active');
    expect(activeStatuses).toHaveLength(2);

    const inactiveStatus = screen.getByText('Inactive');
    expect(inactiveStatus).toBeInTheDocument();
  });

  it('should display company names', () => {
    render(<UserTable users={mockUsers} onDeactivate={mockOnDeactivate} onDelete={mockOnDelete} onRoleChange={mockOnRoleChange} />);

    expect(screen.getAllByText('QP')).toHaveLength(2);
    expect(screen.getByRole('link', { name: 'Example Corp' })).toHaveAttribute('href', '/admin/companies/example-corp');
  });

  it('should render deactivate button for active users', () => {
    render(<UserTable users={mockUsers} onDeactivate={mockOnDeactivate} onDelete={mockOnDelete} onRoleChange={mockOnRoleChange} />);

    const deactivateButtons = screen.getAllByRole('button', { name: /deactivate/i });
    expect(deactivateButtons).toHaveLength(2); // Only for active users
  });

  it('should not render deactivate button for inactive users', () => {
    const inactiveUsers: User[] = [
      {
        id: '1',
        email: 'inactive@example.com',
        role: 'client',
        company_id: 'co-test', company: { id: 'co-test', name: 'Test', slug: 'test', is_active: true }, first_name: null, last_name: null, job_title: null,
        is_active: false,
        must_change_password: false,
        created_at: '2026-09-15T10:00:00Z',
        updated_at: '2026-09-15T10:00:00Z',
      },
    ];

    render(<UserTable users={inactiveUsers} onDeactivate={mockOnDeactivate} onDelete={mockOnDelete} onRoleChange={mockOnRoleChange} />);

    expect(screen.queryByRole('button', { name: /deactivate/i })).not.toBeInTheDocument();
  });

  it('should render delete button for all users', () => {
    render(<UserTable users={mockUsers} onDeactivate={mockOnDeactivate} onDelete={mockOnDelete} onRoleChange={mockOnRoleChange} />);

    const deleteButtons = screen.getAllByRole('button', { name: /delete/i });
    expect(deleteButtons).toHaveLength(3); // All users
  });

  it('should call onDeactivate when deactivate button is clicked', async () => {
    const user = userEvent.setup();
    render(<UserTable users={mockUsers} onDeactivate={mockOnDeactivate} onDelete={mockOnDelete} onRoleChange={mockOnRoleChange} />);

    const deactivateButtons = screen.getAllByRole('button', { name: /deactivate/i });
    await user.click(deactivateButtons[0]);

    expect(mockOnDeactivate).toHaveBeenCalledWith('1');
  });

  it('should call onDelete when delete button is clicked', async () => {
    const user = userEvent.setup();
    render(<UserTable users={mockUsers} onDeactivate={mockOnDeactivate} onDelete={mockOnDelete} onRoleChange={mockOnRoleChange} />);

    const deleteButtons = screen.getAllByRole('button', { name: /delete/i });
    await user.click(deleteButtons[0]);

    expect(mockOnDelete).toHaveBeenCalledWith(mockUsers[0]);
  });

  it('should handle users without company name', () => {
    const usersWithoutCompany: User[] = [
      {
        id: '1',
        email: 'nocompany@example.com',
        role: 'client',
        company_id: null, company: null, first_name: null, last_name: null, job_title: null,
        is_active: true,
        must_change_password: false,
        created_at: '2026-09-15T10:00:00Z',
        updated_at: '2026-09-15T10:00:00Z',
      },
    ];

    render(<UserTable users={usersWithoutCompany} onDeactivate={mockOnDeactivate} onDelete={mockOnDelete} onRoleChange={mockOnRoleChange} />);

    expect(screen.getByText('nocompany@example.com')).toBeInTheDocument();
    expect(screen.getByText('-')).toBeInTheDocument(); // Empty company placeholder
  });

  it('should render correct number of table rows', () => {
    const { container } = render(
      <UserTable users={mockUsers} onDeactivate={mockOnDeactivate} onDelete={mockOnDelete} onRoleChange={mockOnRoleChange} />
    );

    const rows = container.querySelectorAll('tbody tr');
    expect(rows).toHaveLength(3);
  });

  it('shows no Reset password unless the row is allowed it', () => {
    render(
      <UserTable users={mockUsers} onDeactivate={mockOnDeactivate} onDelete={mockOnDelete} onRoleChange={mockOnRoleChange} onResetPassword={vi.fn()} />
    );
    expect(screen.queryByRole('button', { name: /Reset password/ })).not.toBeInTheDocument();
  });

  it('changes a role from the row, but not on your own row', async () => {
    const user = userEvent.setup();
    render(
      <UserTable users={mockUsers} currentUserId="1" onDeactivate={mockOnDeactivate} onDelete={mockOnDelete} onRoleChange={mockOnRoleChange} />
    );

    expect(screen.queryByRole('combobox', { name: 'Change role for dev@qp.local' })).not.toBeInTheDocument();
    const select = screen.getByRole('combobox', { name: 'Change role for client@example.com' });
    expect(select).toHaveValue('client');
    await user.selectOptions(select, 'admin');

    expect(mockOnRoleChange).toHaveBeenCalledWith('3', 'admin');
  });

  it('opens Edit from a row, but not on your own row', async () => {
    const onEdit = vi.fn();
    render(<UserTable users={mockUsers} currentUserId="1" onDeactivate={mockOnDeactivate} onDelete={mockOnDelete} onRoleChange={mockOnRoleChange} onEdit={onEdit} />);

    expect(screen.queryByRole('button', { name: 'Edit dev@qp.local' })).not.toBeInTheDocument();
    await userEvent.setup().click(screen.getByRole('button', { name: 'Edit admin@qp.local' }));
    expect(onEdit).toHaveBeenCalledWith(mockUsers[1]);
  });

  it('offers Reactivate only for an inactive user', async () => {
    const onReactivate = vi.fn();
    render(<UserTable users={mockUsers} onDeactivate={mockOnDeactivate} onDelete={mockOnDelete} onRoleChange={mockOnRoleChange} onReactivate={onReactivate} />);

    expect(screen.queryByRole('button', { name: 'Reactivate admin@qp.local' })).not.toBeInTheDocument();
    await userEvent.setup().click(screen.getByRole('button', { name: 'Reactivate client@example.com' }));
    expect(onReactivate).toHaveBeenCalledWith('3');
  });

  it('shows no Edit or Reactivate without their handlers', () => {
    render(<UserTable users={mockUsers} onDeactivate={mockOnDeactivate} onDelete={mockOnDelete} onRoleChange={mockOnRoleChange} />);
    expect(screen.queryByRole('button', { name: /^(Edit|Reactivate) / })).not.toBeInTheDocument();
  });
});
