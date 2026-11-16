import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { FormBuilderList } from '@/components/dev/FormBuilderList';

const authFetchMock = vi.fn();
vi.mock('@/lib/db/authFetch', () => ({
  authFetch: (...args: unknown[]) => authFetchMock(...args),
}));

const schema = (overrides: Record<string, unknown> = {}) => ({
  id: 'f1',
  slug: 'intake',
  name: 'Intake',
  description: 'Client intake',
  kind: 'module',
  version: 3,
  steps: [
    { id: 's1', title: 'A', description: '', fields: [{ id: 'a' }, { id: 'b' }] },
    { id: 's2', title: 'B', description: '', fields: [{ id: 'c' }] },
  ],
  created_at: '2026-01-05T12:00:00Z',
  updated_at: '2026-01-05T12:00:00Z',
  created_by: 'me',
  ...overrides,
});

const okJson = (body: unknown) => ({ ok: true, json: async () => body });

async function showModules() {
  render(<FormBuilderList />);
  await userEvent.setup().click(await screen.findByRole('tab', { name: 'Modules' }));
}

describe('FormBuilderList (coverage)', () => {
  beforeEach(() => {
    authFetchMock.mockReset();
  });

  it('shows a loading state until the forms arrive', async () => {
    authFetchMock.mockResolvedValue(okJson({ schemas: [] }));
    render(<FormBuilderList />);
    expect(screen.getByText('Loading forms...')).toBeInTheDocument();
    await waitFor(() => expect(screen.getByText('The build sheet flow is missing.')).toBeInTheDocument());
    expect(authFetchMock).toHaveBeenCalledWith('/api/forms');
  });

  it('lists each module with counts, date and description', async () => {
    authFetchMock.mockResolvedValue(okJson({ schemas: [schema()] }));
    await showModules();
    expect(await screen.findByText('Intake')).toBeInTheDocument();
    expect(screen.getByText('Client intake')).toBeInTheDocument();
    expect(screen.getByText('Fields').nextElementSibling).toHaveTextContent('3');
    expect(screen.getByText('Steps').nextElementSibling).toHaveTextContent('2');
    expect(screen.getByText('Version').nextElementSibling).toHaveTextContent('3');
  });

  it('omits the description when a module has none', async () => {
    authFetchMock.mockResolvedValue(okJson({ schemas: [schema({ description: '' })] }));
    await showModules();
    await screen.findByText('Intake');
    expect(screen.queryByText('Client intake')).toBeNull();
  });

  it('treats a response with no schemas key as an empty list', async () => {
    authFetchMock.mockResolvedValue(okJson({}));
    render(<FormBuilderList />);
    expect(await screen.findByText('The build sheet flow is missing.')).toBeInTheDocument();
  });

  it('shows the fetch error when the response is not ok', async () => {
    authFetchMock.mockResolvedValue({ ok: false, json: async () => ({}) });
    render(<FormBuilderList />);
    expect(await screen.findByText('Failed to fetch forms')).toBeInTheDocument();
  });

  it('shows a generic message when a non-Error is thrown', async () => {
    authFetchMock.mockRejectedValue('boom');
    render(<FormBuilderList />);
    expect(await screen.findByText('Failed to load forms')).toBeInTheDocument();
  });
});
