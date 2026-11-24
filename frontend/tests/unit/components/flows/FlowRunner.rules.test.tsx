import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { authFetch } from '@/lib/db/authFetch';
import { FlowRunner } from '@/components/flows/FlowRunner';
import type { Build } from '@/lib/flows/types';
import { answersWith, testModules } from '../../lib/flows/fixtures';

vi.mock('@/lib/db/authFetch', () => ({ authFetch: vi.fn() }));

const reply = (body: unknown = {}) => ({ ok: true, status: 200, json: async () => body }) as unknown as Response;
const standard: Build = { id: 'b0', type: 'standard', name: 'Standard assembly 1', dieArrival: 'tape', modules: {} };

const rule = (id: string, action: object) => ({
  id, field: 'note', operator: 'eq', right: { value: 'ok' }, severity: 'warning', message: `Check ${id}`, action,
});

function modulesWithActions() {
  const modules = testModules();
  const start = modules['shared-start'];
  modules['shared-start'] = {
    ...start,
    steps: [{
      ...start.steps[0],
      rules: [
        rule('add', { kind: 'addService', service: 'waferPrep', label: 'Add back grinding' }),
        rule('go', { kind: 'goTo', section: 'furnished', label: 'Go to materials' }),
      ],
    }],
  } as (typeof modules)[string];
  return modules;
}

describe('FlowRunner rule actions', () => {
  it('adds wafer prep and jumps to it, then opens another section', async () => {
    const user = userEvent.setup();
    const answers = answersWith({ start: { main: { note: 'Done' } }, builds: [standard] });
    vi.mocked(authFetch).mockImplementation(async (url: string) =>
      url === '/api/flows/build-sheet'
        ? reply({ formId: 'f1', name: 'QP Build Sheet', modules: modulesWithActions(), pins: {}, answers, position: { section: 'start', step: 0 } })
        : reply(),
    );
    render(<FlowRunner onDraftSaved={vi.fn()} />);
    expect(screen.queryByRole('button', { name: /^Wafer Prep,/ })).not.toBeInTheDocument();
    await user.click(await screen.findByRole('button', { name: 'Add back grinding' }));
    expect(await screen.findByRole('button', { name: /^Wafer Prep,/ })).toBeInTheDocument();
    expect(await screen.findByRole('heading', { name: 'Wafer Prep' })).toBeInTheDocument();
    // Return to Shared Start and verify Go to materials still jumps cleanly.
    await user.click(screen.getByRole('button', { name: /^Shared Start,/ }));
    await user.click(await screen.findByRole('button', { name: 'Go to materials' }));
    expect(await screen.findByRole('heading', { name: 'Furnished Materials' })).toBeInTheDocument();
  });

  it('lists the warnings still showing on the last page, by section', async () => {
    const modules = testModules();
    const withWarning = (slug: string, id: string) => {
      const m = modules[slug];
      modules[slug] = {
        ...m,
        steps: [{ ...m.steps[0], rules: [{ id, field: 'note', operator: 'eq', right: { value: 'ok' }, severity: 'warning', message: `Check ${id}` }] }],
      } as (typeof modules)[string];
    };
    withWarning('shared-start', 'start');
    withWarning('marking', 'marking');
    const done = { main: { note: 'Done' } };
    const build: Build = { ...standard, id: 'b_aaaaaaaaaa', modules: { dieInfo: done, package: done, wireBond: done, sealing: done, marking: done } };
    const answers = answersWith({ start: done, furnished: done, ending: done, builds: [build] });
    vi.mocked(authFetch).mockImplementation(async (url: string) =>
      url === '/api/flows/build-sheet'
        ? reply({ formId: 'f1', name: 'QP Build Sheet', modules, pins: {}, answers, position: { section: 'ending', step: 0 } })
        : reply(),
    );
    render(<FlowRunner onDraftSaved={vi.fn()} />);
    expect(await screen.findByText('Please check before you submit')).toBeInTheDocument();
    expect(screen.getByText('Shared Start:')).toBeInTheDocument();
    expect(screen.getByText('Standard assembly 1, Marking:')).toBeInTheDocument();
    expect(screen.getByText('Check marking')).toBeInTheDocument();
  });

  it('stops submit on a carried-over value the user has not confirmed', async () => {
    const user = userEvent.setup();
    const modules = testModules();
    const start = modules['shared-start'];
    modules['shared-start'] = {
      ...start,
      steps: [{ ...start.steps[0], fields: [{ ...start.steps[0].fields[0], linkedTo: { ref: 'furnished.main.note', source: 'Materials' } }] }],
    } as (typeof modules)[string];
    const done = { main: { note: 'Done' } };
    const answers = answersWith({ start: { main: { note: 'Mine' } }, furnished: done, ending: done, services: { waferPrep: true }, waferPrep: done });
    vi.mocked(authFetch).mockImplementation(async (url: string) =>
      url === '/api/flows/build-sheet'
        ? reply({ formId: 'f1', name: 'QP Build Sheet', modules, pins: {}, answers, position: { section: 'ending', step: 0 } })
        : reply(),
    );
    render(<FlowRunner onDraftSaved={vi.fn()} />);
    await user.click(await screen.findByRole('button', { name: 'Submit' }));
    expect(await screen.findByText('Confirm the values carried over from earlier sections.')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Shared Start' })).toBeInTheDocument();
    expect(screen.getByText('Materials now gives Done. You entered Mine.')).toBeInTheDocument();
    expect(vi.mocked(authFetch).mock.calls.some(([url]) => String(url).endsWith('/submit'))).toBe(false);
  });

  it('scrolls to and focuses the source field when opening a linked field source', async () => {
    const user = userEvent.setup();
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    const modules = testModules();
    const start = modules['shared-start'];
    modules['shared-start'] = {
      ...start,
      steps: [{ ...start.steps[0], fields: [{ ...start.steps[0].fields[0], linkedTo: { ref: 'furnished.main.note', source: 'Materials' } }] }],
    } as (typeof modules)[string];
    const done = { main: { note: 'Done' } };
    const answers = answersWith({ start: { main: {} }, furnished: done, ending: done, builds: [standard] });
    vi.mocked(authFetch).mockImplementation(async (url: string) =>
      url === '/api/flows/build-sheet'
        ? reply({ formId: 'f1', name: 'QP Build Sheet', modules, pins: {}, answers, position: { section: 'start', step: 0 } })
        : reply(),
    );
    render(<FlowRunner onDraftSaved={vi.fn()} />);
    await user.click(await screen.findByRole('button', { name: 'Open Materials' }));
    const targetInput = await screen.findByLabelText(/Note/);
    expect(document.activeElement).toBe(targetInput);
    expect(scrollTo).toHaveBeenCalled();
    scrollTo.mockRestore();
  });

  it('falls back to the section heading when a goTo target field is not on the page', async () => {
    const user = userEvent.setup();
    const modules = testModules();
    const start = modules['shared-start'];
    modules['shared-start'] = {
      ...start,
      steps: [{
        ...start.steps[0],
        rules: [rule('missing', { kind: 'goTo', section: 'furnished', field: 'missing_field', label: 'Go to missing' })],
      }],
    } as (typeof modules)[string];
    const answers = answersWith({ start: { main: { note: 'Done' } }, builds: [standard] });
    vi.mocked(authFetch).mockImplementation(async (url: string) =>
      url === '/api/flows/build-sheet'
        ? reply({ formId: 'f1', name: 'QP Build Sheet', modules, pins: {}, answers, position: { section: 'start', step: 0 } })
        : reply(),
    );
    render(<FlowRunner onDraftSaved={vi.fn()} />);
    await user.click(await screen.findByRole('button', { name: 'Go to missing' }));
    const heading = await screen.findByRole('heading', { name: 'Furnished Materials' });
    expect(document.activeElement).toBe(heading);
  });
});
