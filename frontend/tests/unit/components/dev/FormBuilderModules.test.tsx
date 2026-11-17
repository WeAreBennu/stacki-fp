import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { FormBuilderList } from '@/components/dev/FormBuilderList';

vi.mock('@/lib/db/authFetch', () => ({
  authFetch: vi.fn(),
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

const respondWith = (schemas: unknown[]) =>
  vi.mocked(authFetch).mockResolvedValue({ ok: true, json: async () => ({ schemas }) } as any);

describe('FormBuilderList tabs and kinds', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    respondWith([intake, sheet, bga]);
  });

  it('shows the flow on the Build sheet tab and modules on the Modules tab, never ordinary forms', async () => {
    const user = userEvent.setup();
    render(<FormBuilderList />);

    await screen.findByText('Build Sheet');
    expect(screen.queryByText('Intake Form')).toBeNull();
    expect(screen.queryByText('BGA Package')).toBeNull();

    await user.click(screen.getByRole('tab', { name: 'Modules' }));
    expect(await screen.findByText('BGA Package')).toBeInTheDocument();
    expect(screen.queryByText('Intake Form')).toBeNull();
    expect(screen.queryByText('Build Sheet')).toBeNull();
  });

  it('offers no create or access buttons', async () => {
    const user = userEvent.setup();
    render(<FormBuilderList />);
    await screen.findByText('Build Sheet');
    expect(buttonNames(cardOf('Build Sheet'))).toEqual(['Preview']);
    expect(screen.queryByRole('button', { name: /new|create|assign/i })).toBeNull();

    await user.click(screen.getByRole('tab', { name: 'Modules' }));
    await screen.findByText('BGA Package');
    expect(buttonNames(cardOf('BGA Package'))).toEqual(['Edit']);
    expect(screen.queryByRole('button', { name: /new|create|assign/i })).toBeNull();
  });

  it('shows the description of a row that has one', async () => {
    respondWith([{ ...sheet, description: 'The QP build sheet' }]);
    render(<FormBuilderList />);
    expect(await screen.findByText('The QP build sheet')).toBeInTheDocument();
  });

  it('shows an empty state on each tab', async () => {
    const user = userEvent.setup();
    respondWith([]);
    render(<FormBuilderList />);
    expect(await screen.findByText('The build sheet flow is missing.')).toBeInTheDocument();
    await user.click(screen.getByRole('tab', { name: 'Modules' }));
    expect(screen.getByText('No modules yet.')).toBeInTheDocument();
  });
});
