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

const field = (id: string) => ({ id, label: id, type: 'text' });
const module = (slug: string, steps: { id: string; title: string; fields: unknown[] }[]) =>
  ({ ...base, id: slug, slug, name: slug, kind: 'module', steps });

describe('FormBuilderList', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("counts a flow's steps and fields across the modules it uses (QA-MAP:steps-count)", async () => {
    vi.mocked(authFetch).mockResolvedValue({
      ok: true,
      json: async () => ({
        schemas: [
          { ...base, id: 'flow-1', slug: 'build-sheet', name: 'QP Build Sheet', kind: 'flow', steps: [] },
          module('die-info', [{ id: 'die', title: 'Die', fields: [field('a'), field('b')] }]),
          module('marking', [
            { id: 'm1', title: 'Mark 1', fields: [field('c')] },
            { id: 'm2', title: 'Mark 2', fields: [field('d')] },
          ]),
          // Not used by the build sheet flow: left out of its counts.
          module('unrelated', [{ id: 'u', title: 'U', fields: [field('e'), field('f'), field('g')] }]),
        ],
      }),
    } as any);
    render(<FormBuilderList />);

    const card = (await screen.findByText('QP Build Sheet')).closest('div.rounded-lg') as HTMLElement;
    const stat = (label: string) => within(card).getByText(label).nextElementSibling;
    expect(stat('Steps')).toHaveTextContent('3');
    expect(stat('Fields')).toHaveTextContent('4');
  });

  it('previews the flow and edits a module by slug, never by database id', async () => {
    const user = userEvent.setup();
    const open = vi.spyOn(window, 'open').mockImplementation(() => null);
    Object.defineProperty(window, 'location', { value: { href: '' }, writable: true, configurable: true });
    vi.mocked(authFetch).mockResolvedValue({
      ok: true,
      json: async () => ({
        schemas: [
          { ...base, id: 'flow-1', slug: 'build-sheet', name: 'Build Sheet', kind: 'flow' },
          { ...base, id: 'mod-1', slug: 'bga-package', name: 'BGA Package', kind: 'module' },
        ],
      }),
    } as any);
    render(<FormBuilderList />);

    await user.click(await screen.findByRole('button', { name: 'Preview' }));
    expect(open).toHaveBeenCalledWith('/forms/build-sheet', '_blank');

    await user.click(screen.getByRole('tab', { name: 'Modules' }));
    await user.click(await screen.findByRole('button', { name: 'Edit' }));
    expect(window.location.href).toBe('/dev/forms/bga-package/edit');
  });
});
