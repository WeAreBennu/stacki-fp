import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { FormBuilderList } from '@/components/dev/FormBuilderList';

vi.mock('@/lib/db/authFetch', () => ({
  authFetch: vi.fn(),
}));

vi.mock('@/components/dev/FormPermissionsDialog', () => ({
  FormPermissionsDialog: ({ formName, open }: { formName: string; open: boolean }) =>
    open ? <div>Access for {formName}</div> : null,
}));

import { authFetch } from '@/lib/db/authFetch';

const base = {
  version: 1,
  steps: [{ id: 'step_1', title: 'Step 1', fields: [] }],
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
  created_by: 'dev-1',
};

const intake = { ...base, id: 'form-1', slug: 'intake-form', name: 'Intake Form', kind: 'form' };
const sheet = { ...base, id: 'flow-1', slug: 'build-sheet', name: 'Build Sheet', kind: 'flow' };
const bga = { ...base, id: 'mod-1', slug: 'bga-package', name: 'BGA Package', kind: 'module' };

// The card root is a direct child of the grid that holds the form rows.
const cardOf = (title: string) => screen.getByText(title).closest('.grid > *') as HTMLElement;
const buttonNames = (card: HTMLElement) => within(card).getAllByRole('button').map((b) => b.textContent);

describe('FormBuilderList tabs and kinds', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(authFetch).mockResolvedValue({
      ok: true,
      json: async () => ({ schemas: [intake, sheet, bga] }),
    } as any);
    Object.defineProperty(window, 'location', { value: { href: '' }, writable: true, configurable: true });
  });

  it('shows forms and flows on the Forms tab and modules on the Modules tab', async () => {
    const user = userEvent.setup();
    render(<FormBuilderList role="developer" />);

    await screen.findByText('Intake Form');
    expect(screen.getByText('Build Sheet')).toBeInTheDocument();
    expect(screen.queryByText('BGA Package')).toBeNull();

    await user.click(screen.getByRole('tab', { name: 'Modules' }));
    expect(await screen.findByText('BGA Package')).toBeInTheDocument();
    expect(screen.queryByText('Intake Form')).toBeNull();
    expect(screen.queryByText('Build Sheet')).toBeNull();
  });

  it('shows only Assign Access on a flow row', async () => {
    render(<FormBuilderList role="developer" />);
    await screen.findByText('Build Sheet');
    expect(buttonNames(cardOf('Build Sheet'))).toEqual(['Assign Access']);
  });

  it('opens the access dialog from a flow row', async () => {
    const user = userEvent.setup();
    render(<FormBuilderList role="developer" />);
    await screen.findByText('Build Sheet');
    await user.click(within(cardOf('Build Sheet')).getByRole('button', { name: 'Assign Access' }));
    expect(screen.getByText('Access for Build Sheet')).toBeInTheDocument();
  });

  it('shows the description of a form that has one', async () => {
    vi.mocked(authFetch).mockResolvedValue({
      ok: true,
      json: async () => ({ schemas: [{ ...intake, description: 'Client intake' }] }),
    } as any);
    render(<FormBuilderList role="developer" />);
    expect(await screen.findByText('Client intake')).toBeInTheDocument();
  });

  it('shows Edit, Preview and Assign Access on an ordinary form for a developer', async () => {
    render(<FormBuilderList role="developer" />);
    await screen.findByText('Intake Form');
    expect(buttonNames(cardOf('Intake Form'))).toEqual(['Edit', 'Preview', 'Assign Access']);
  });

  it('shows Edit only on a module card and opens it by slug', async () => {
    const user = userEvent.setup();
    render(<FormBuilderList role="developer" />);
    await user.click(await screen.findByRole('tab', { name: 'Modules' }));
    await screen.findByText('BGA Package');
    expect(buttonNames(cardOf('BGA Package'))).toEqual(['Edit']);

    await user.click(within(cardOf('BGA Package')).getByRole('button', { name: 'Edit' }));
    expect(window.location.href).toBe('/dev/forms/bga-package/edit');
  });

  it('sends a developer to the module create page from the Modules tab', async () => {
    const user = userEvent.setup();
    render(<FormBuilderList role="developer" />);
    await user.click(await screen.findByRole('tab', { name: 'Modules' }));
    await user.click(screen.getByRole('button', { name: 'Create New Module' }));
    expect(window.location.href).toBe('/dev/forms/new?kind=module');
  });

  it('shows the create-module empty state to a developer', async () => {
    const user = userEvent.setup();
    vi.mocked(authFetch).mockResolvedValue({ ok: true, json: async () => ({ schemas: [intake] }) } as any);
    render(<FormBuilderList role="developer" />);
    await user.click(await screen.findByRole('tab', { name: 'Modules' }));
    expect(screen.getByText('No modules yet')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Create Your First Module' }));
    expect(window.location.href).toBe('/dev/forms/new?kind=module');
  });

  it('shows the empty state without create buttons to an admin', async () => {
    const user = userEvent.setup();
    vi.mocked(authFetch).mockResolvedValue({ ok: true, json: async () => ({ schemas: [] }) } as any);
    render(<FormBuilderList role="admin" />);
    await screen.findByText('No forms yet');
    expect(screen.queryByRole('button', { name: 'Create Your First Form' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Create New Form' })).toBeNull();
    await user.click(screen.getByRole('tab', { name: 'Modules' }));
    expect(screen.getByText('No modules yet')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Create Your First Module' })).toBeNull();
  });

  it('gives an admin no create buttons and no Edit on ordinary forms', async () => {
    const user = userEvent.setup();
    render(<FormBuilderList role="admin" />);
    await screen.findByText('Intake Form');
    expect(screen.queryByRole('button', { name: 'Create New Form' })).toBeNull();
    expect(buttonNames(cardOf('Intake Form'))).toEqual(['Preview', 'Assign Access']);
    expect(buttonNames(cardOf('Build Sheet'))).toEqual(['Assign Access']);

    await user.click(screen.getByRole('tab', { name: 'Modules' }));
    expect(screen.queryByRole('button', { name: 'Create New Module' })).toBeNull();
    expect(buttonNames(cardOf('BGA Package'))).toEqual(['Edit']);
  });
});
