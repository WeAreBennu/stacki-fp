import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { FormBuilderList } from '@/components/dev/FormBuilderList';

const authFetchMock = vi.fn();
vi.mock('@/lib/db/authFetch', () => ({
  authFetch: (...args: unknown[]) => authFetchMock(...args),
}));

const permissionsDialogProps: Array<{ formId: string; formName: string; onClose: () => void }> = [];
vi.mock('@/components/dev/FormPermissionsDialog', () => ({
  FormPermissionsDialog: (props: { formId: string; formName: string; onClose: () => void }) => {
    permissionsDialogProps.push(props);
    return <div role="dialog" aria-label={`Access for ${props.formName}`}>permissions</div>;
  },
}));

const schema = (overrides: Record<string, unknown> = {}) => ({
  id: 'f1',
  slug: 'intake',
  name: 'Intake',
  description: 'Client intake',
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

describe('FormBuilderList (coverage)', () => {
  const originalLocation = window.location;
  let openSpy: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    authFetchMock.mockReset();
    permissionsDialogProps.length = 0;
    openSpy = vi.fn();
    vi.stubGlobal('open', openSpy);
    Object.defineProperty(window, 'location', {
      value: { href: 'http://localhost/dev/forms', origin: 'http://localhost' },
      writable: true,
      configurable: true,
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    Object.defineProperty(window, 'location', { value: originalLocation, writable: true, configurable: true });
  });

  it('shows a loading state until the forms arrive', async () => {
    authFetchMock.mockResolvedValue(okJson({ schemas: [] }));
    render(<FormBuilderList />);
    expect(screen.getByText('Loading forms...')).toBeInTheDocument();
    await waitFor(() => expect(screen.getByText('No forms yet')).toBeInTheDocument());
    expect(authFetchMock).toHaveBeenCalledWith('/api/forms');
  });

  it('lists each form with counts, date and description', async () => {
    authFetchMock.mockResolvedValue(okJson({ schemas: [schema()] }));
    render(<FormBuilderList />);
    expect(await screen.findByText('Intake')).toBeInTheDocument();
    expect(screen.getByText('Client intake')).toBeInTheDocument();
    expect(screen.getByText('Fields:').parentElement).toHaveTextContent('Fields: 3');
    expect(screen.getByText('Steps:').parentElement).toHaveTextContent('Steps: 2');
    expect(screen.getByText('Version:').parentElement).toHaveTextContent('Version: 3');
  });

  it('omits the description when a form has none', async () => {
    authFetchMock.mockResolvedValue(okJson({ schemas: [schema({ description: '' })] }));
    render(<FormBuilderList />);
    await screen.findByText('Intake');
    expect(screen.queryByText('Client intake')).toBeNull();
  });

  it('treats a response with no schemas key as an empty list', async () => {
    authFetchMock.mockResolvedValue(okJson({}));
    render(<FormBuilderList />);
    expect(await screen.findByText('No forms yet')).toBeInTheDocument();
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

  it('navigates to the create page from the header and the empty state', async () => {
    const user = userEvent.setup();
    authFetchMock.mockResolvedValue(okJson({ schemas: [] }));
    render(<FormBuilderList />);
    await screen.findByText('No forms yet');
    await user.click(screen.getByRole('button', { name: 'Create Your First Form' }));
    expect(window.location.href).toBe('/dev/forms/new');
    window.location.href = 'http://localhost/dev/forms';
    await user.click(screen.getByRole('button', { name: 'Create New Form' }));
    expect(window.location.href).toBe('/dev/forms/new');
  });

  it('edits by slug and previews in a new tab', async () => {
    const user = userEvent.setup();
    authFetchMock.mockResolvedValue(okJson({ schemas: [schema()] }));
    render(<FormBuilderList />);
    await screen.findByText('Intake');
    await user.click(screen.getByRole('button', { name: 'Edit' }));
    expect(window.location.href).toBe('/dev/forms/intake/edit');
    await user.click(screen.getByRole('button', { name: 'Preview' }));
    expect(openSpy).toHaveBeenCalledWith('/forms/intake', '_blank');
  });

  it('opens and closes the access dialog for a form', async () => {
    const user = userEvent.setup();
    authFetchMock.mockResolvedValue(okJson({ schemas: [schema()] }));
    render(<FormBuilderList />);
    await screen.findByText('Intake');
    await user.click(screen.getByRole('button', { name: 'Assign Access' }));
    expect(permissionsDialogProps[permissionsDialogProps.length - 1]).toMatchObject({
      formId: 'f1',
      formName: 'Intake',
    });
    expect(screen.getByRole('dialog', { name: 'Access for Intake' })).toBeInTheDocument();
    permissionsDialogProps[permissionsDialogProps.length - 1].onClose();
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });
});
