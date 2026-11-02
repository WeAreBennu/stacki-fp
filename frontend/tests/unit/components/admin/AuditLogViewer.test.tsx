// AuditLogViewer component tests
// Part of Issue #16 - Create Audit Log Viewer

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AuditLogViewer } from '@/components/admin/AuditLogViewer';

// Mock fetch
global.fetch = vi.fn();

const mockAuditLogs = {
  logs: [
    {
      id: '1',
      user_id: 'user-1',
      user_email: 'admin@example.com',
      user_role: 'admin',
      action: 'INSERT' as const,
      resource_type: 'user' as const,
      resource_id: 'resource-1',
      old_data: null,
      new_data: { name: 'John', email: 'john@example.com' },
      created_at: '2024-01-01T12:00:00Z',
    },
    {
      id: '2',
      user_id: 'user-1',
      user_email: 'admin@example.com',
      user_role: 'admin',
      action: 'UPDATE' as const,
      resource_type: 'submission' as const,
      resource_id: 'resource-2',
      old_data: { status: 'draft' },
      new_data: { status: 'submitted' },
      created_at: '2024-01-01T13:00:00Z',
    },
  ],
  total: 2,
  page: 1,
  limit: 50,
  totalPages: 1,
};

describe('AuditLogViewer', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    (global.fetch as any).mockResolvedValue({
      ok: true,
      json: async () => mockAuditLogs,
    });
  });

  it('should render loading state initially', () => {
    render(<AuditLogViewer />);
    expect(screen.getByText(/loading audit logs/i)).toBeInTheDocument();
  });

  it('should fetch and display audit logs', async () => {
    render(<AuditLogViewer />);

    await waitFor(() => {
      expect(screen.getAllByText('admin@example.com')).toHaveLength(2);
    });

    // Use getAllByText since these appear in both badges and filter buttons
    expect(screen.getAllByText('INSERT').length).toBeGreaterThan(0);
    expect(screen.getAllByText('UPDATE').length).toBeGreaterThan(0);
    expect(screen.getAllByText('user').length).toBeGreaterThan(0);
    expect(screen.getAllByText('submission').length).toBeGreaterThan(0);
  });

  it('should display total count', async () => {
    render(<AuditLogViewer />);

    await waitFor(() => {
      expect(screen.getByText('2 total entries')).toBeInTheDocument();
    });
  });

  it('should handle error state', async () => {
    (global.fetch as any).mockRejectedValue(new Error('Failed to fetch'));

    render(<AuditLogViewer />);

    await waitFor(() => {
      expect(screen.getByText(/failed to fetch/i)).toBeInTheDocument();
    }, { timeout: 2000 });
  });

  it('should display empty state when no logs', async () => {
    (global.fetch as any).mockResolvedValue({
      ok: true,
      json: async () => ({ ...mockAuditLogs, logs: [], total: 0 }),
    });

    render(<AuditLogViewer />);

    await waitFor(() => {
      expect(screen.getByText(/no audit logs found/i)).toBeInTheDocument();
    });
  });

  it('should filter by action', async () => {
    const user = userEvent.setup();
    render(<AuditLogViewer />);

    await waitFor(() => {
      expect(screen.getAllByText('admin@example.com')).toHaveLength(2);
    });

    const insertButton = screen.getByRole('button', { name: 'INSERT' });
    await user.click(insertButton);

    await waitFor(() => {
      expect(global.fetch).toHaveBeenCalledWith(
        expect.stringContaining('action=INSERT'),
        expect.anything()
      );
    });
  });

  it('should filter by resource type', async () => {
    const user = userEvent.setup();
    render(<AuditLogViewer />);

    await waitFor(() => {
      expect(screen.getAllByText('admin@example.com')).toHaveLength(2);
    });

    const userButton = screen.getByRole('button', { name: 'user' });
    await user.click(userButton);

    await waitFor(() => {
      expect(global.fetch).toHaveBeenCalledWith(
        expect.stringContaining('resource_type=user'),
        expect.anything()
      );
    });
  });

  it('should filter by date range', async () => {
    const user = userEvent.setup();
    render(<AuditLogViewer />);

    await waitFor(() => {
      expect(screen.getAllByText('admin@example.com')).toHaveLength(2);
    });

    await user.click(screen.getByLabelText('From'));
    const day = screen.getByRole('gridcell', { name: '15' }).querySelector('button') as HTMLButtonElement;
    await user.click(day);

    const today = new Date();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    await waitFor(() => {
      expect(global.fetch).toHaveBeenCalledWith(
        expect.stringContaining(`date_from=${today.getFullYear()}-${month}-15`),
        expect.anything()
      );
    });
  });

  it('should handle pagination', async () => {
    const user = userEvent.setup();
    const multiPageLogs = {
      ...mockAuditLogs,
      totalPages: 3,
      page: 1,
    };

    (global.fetch as any).mockResolvedValue({
      ok: true,
      json: async () => multiPageLogs,
    });

    render(<AuditLogViewer />);

    await waitFor(() => {
      expect(screen.getByText('Page 1 of 3')).toBeInTheDocument();
    });

    const nextButton = screen.getByRole('button', { name: /next/i });
    expect(nextButton).not.toBeDisabled();

    await user.click(nextButton);

    await waitFor(() => {
      expect(global.fetch).toHaveBeenCalledWith(
        expect.stringContaining('page=2'),
        expect.anything()
      );
    });
  });

  it('hides paging when there is only one page', async () => {
    render(<AuditLogViewer />);

    await waitFor(() => {
      expect(screen.getAllByText('admin@example.com')).toHaveLength(2);
    });

    expect(screen.queryByRole('navigation', { name: 'Pagination' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Previous page' })).not.toBeInTheDocument();
  });

  it('should open detail dialog when clicking view', async () => {
    const user = userEvent.setup();
    render(<AuditLogViewer />);

    await waitFor(() => {
      expect(screen.getAllByText('admin@example.com')).toHaveLength(2);
    });

    const viewButtons = screen.getAllByRole('button', { name: /view details/i });
    await user.click(viewButtons[0]);

    await waitFor(() => {
      expect(screen.getByText('Audit log details')).toBeInTheDocument();
    });
  });

  it('should display diff in detail dialog', async () => {
    const user = userEvent.setup();
    render(<AuditLogViewer />);

    await waitFor(() => {
      expect(screen.getAllByText('admin@example.com')).toHaveLength(2);
    });

    const viewButtons = screen.getAllByRole('button', { name: /view details/i });
    await user.click(viewButtons[1]); // Click the UPDATE log

    await waitFor(() => {
      expect(screen.getByText('Audit log details')).toBeInTheDocument();
    });

    expect(screen.getByText('status')).toBeInTheDocument();
    expect(screen.getByText('draft')).toBeInTheDocument();
    expect(screen.getByText('submitted')).toBeInTheDocument();
  });

  it('should export CSV', async () => {
    const user = userEvent.setup();
    const createObjectURL = vi.fn(() => 'blob:mock-url');
    const revokeObjectURL = vi.fn();
    global.URL.createObjectURL = createObjectURL;
    global.URL.revokeObjectURL = revokeObjectURL;

    const mockClick = vi.fn();
    const mockAnchor = document.createElement('a');
    mockAnchor.click = mockClick;
    const originalCreateElement = document.createElement.bind(document);
    vi.spyOn(document, 'createElement').mockImplementation((tagName: string) =>
      tagName === 'a' ? mockAnchor : originalCreateElement(tagName)
    );

    render(<AuditLogViewer />);

    await waitFor(() => {
      expect(screen.getAllByText('admin@example.com')).toHaveLength(2);
    });

    const exportButton = screen.getByRole('button', { name: /export csv/i });
    await user.click(exportButton);

    expect(createObjectURL).toHaveBeenCalled();
    expect(mockClick).toHaveBeenCalled();
    expect(revokeObjectURL).toHaveBeenCalled();
  });

  it('should display action badges with correct colors', async () => {
    render(<AuditLogViewer />);

    await waitFor(() => {
      expect(screen.getAllByText('admin@example.com')).toHaveLength(2);
    });

    // Just verify the badges exist with the right classes
    const allElements = screen.getAllByText('INSERT');
    const insertBadge = Array.from(allElements).find(el =>
      el.className.includes('text-success')
    );
    expect(insertBadge).toBeTruthy();

    const updateElements = screen.getAllByText('UPDATE');
    const updateBadge = Array.from(updateElements).find(el =>
      el.className.includes('text-info')
    );
    expect(updateBadge).toBeTruthy();
  });

  it('should display system user when user_id is null', async () => {
    const systemLog = {
      ...mockAuditLogs,
      logs: [
        {
          ...mockAuditLogs.logs[0],
          user_id: null,
          user_email: null,
          user_role: null,
        },
      ],
    };

    (global.fetch as any).mockResolvedValue({
      ok: true,
      json: async () => systemLog,
    });

    render(<AuditLogViewer />);

    await waitFor(() => {
      expect(screen.getByText('System')).toBeInTheDocument();
    });
  });

  it('should handle multiple filters simultaneously', async () => {
    const user = userEvent.setup();
    render(<AuditLogViewer />);

    await waitFor(() => {
      expect(screen.getAllByText('admin@example.com')).toHaveLength(2);
    });

    // Apply action filter (use button role to get filter button, not badge)
    const insertButton = screen.getByRole('button', { name: 'INSERT' });
    await user.click(insertButton);

    // Apply resource filter
    const userButton = screen.getByRole('button', { name: 'user' });
    await user.click(userButton);

    await waitFor(() => {
      expect(global.fetch).toHaveBeenCalledWith(
        expect.stringMatching(/action=INSERT.*resource_type=user|resource_type=user.*action=INSERT/),
        expect.anything()
      );
    });
  });
});
