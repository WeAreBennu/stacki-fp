import { describe, it, expect, vi, beforeEach } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { authFetch } from '@/lib/db/authFetch';
import { FlowRunner } from '@/components/flows/FlowRunner';
import { emptyAnswers } from '@/lib/flows/answers';
import type { Build, FlowAnswers, FlowPosition } from '@/lib/flows/types';
import { answersWith, testModules } from '../../lib/flows/fixtures';

vi.mock('@/lib/db/authFetch', () => ({ authFetch: vi.fn() }));

const mocked = vi.mocked(authFetch);

const filled = () => ({ main: { note: 'Done' } });
const overmold: Build = { id: 'b1', type: 'overmold', name: 'Overmold 1', dieArrival: 'tape', modules: {} };
const standard: Build = { id: 'b0', type: 'standard', name: 'Standard assembly 1', dieArrival: 'tape', modules: {} };
const withBuilds = (...builds: Build[]) => answersWith({ start: filled(), builds });

// Lets pending promise callbacks (load, submit) settle under fake timers.
async function flushPromises() {
  for (let i = 0; i < 10; i++) {
    await act(async () => {
      await Promise.resolve();
    });
  }
}

function reply(status: number, body: unknown = {}): Response {
  return { ok: status < 400, status, json: async () => body } as unknown as Response;
}

let draftReply: Response;
let submitReply: Response;
let submitError: Error | null;

beforeEach(() => {
  mocked.mockReset();
  draftReply = reply(200);
  submitReply = reply(200);
  submitError = null;
});

function renderRunner(
  answers: FlowAnswers,
  position: FlowPosition | null = null,
  modules = testModules(),
) {
  mocked.mockImplementation(async (url: string) => {
    if (url === '/api/flows/build-sheet') {
      return reply(200, {
        formId: 'f1',
        name: 'QP Build Sheet',
        modules,
        pins: { 'shared-start': 1 },
        answers,
        position,
      });
    }
    if (url.endsWith('/draft')) return draftReply;
    if (url.endsWith('/submit')) {
      if (submitError) throw submitError;
      return submitReply;
    }
    throw new Error(`unexpected ${url}`);
  });
  return render(<FlowRunner onDraftSaved={vi.fn()} />);
}

describe('FlowRunner', () => {
  it('shows the loading state, then the start section without an ITAR notice before ITAR is answered', async () => {
    renderRunner(emptyAnswers());
    expect(screen.getByText('Loading build sheet...')).toBeInTheDocument();
    expect(await screen.findByRole('heading', { name: 'QP Build Sheet' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Shared Start' })).toBeInTheDocument();
    expect(screen.queryByRole('complementary', { name: 'ITAR-controlled data' })).not.toBeInTheDocument();
  });

  it('shows the load error when the flow cannot be loaded', async () => {
    mocked.mockResolvedValue(reply(500));
    render(<FlowRunner onDraftSaved={vi.fn()} />);
    expect(await screen.findByText('Failed to load the build sheet')).toBeInTheDocument();
  });

  it('opens furnished materials in the outline once services passes, even with start unfinished', async () => {
    renderRunner(answersWith({ services: { waferPrep: true } }), { section: 'services', step: 0 });
    expect(await screen.findByRole('button', { name: /^Furnished Materials,/ })).toBeEnabled();
  });

  it('disables outline sections past services until services passes', async () => {
    renderRunner(emptyAnswers(), { section: 'start', step: 0 });
    await screen.findByRole('heading', { name: 'Shared Start' });
    expect(screen.getByRole('button', { name: /^Furnished Materials,/ })).toBeDisabled();
    expect(screen.getByRole('button', { name: /^Shared Start,/ })).toBeEnabled();
  });

  it('blocks Next on services while a ticked build has no die arrival', async () => {
    const user = userEvent.setup();
    renderRunner(answersWith({ start: filled() }), { section: 'services', step: 0 });
    await user.click(await screen.findByRole('checkbox', { name: 'Overmold' }));
    await user.click(screen.getByRole('button', { name: 'Next' }));
    expect(await screen.findByText('Choose how the die arrive')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Overmold 1' })).not.toBeInTheDocument();
  });

  it('walks from services into the page of a build and saves the draft', async () => {
    const user = userEvent.setup();
    renderRunner(answersWith({ start: filled(), furnished: filled(), builds: [overmold] }), { section: 'start', step: 0 });
    await user.click(await screen.findByRole('button', { name: 'Next' }));
    expect(await screen.findByRole('group', { name: 'Services' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Next' }));
    expect(await screen.findByRole('heading', { name: 'Furnished Materials' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Next' }));
    expect(await screen.findByRole('heading', { name: 'Overmold 1' })).toBeInTheDocument();
    expect(mocked.mock.calls.some(([url]) => url === '/api/forms/f1/draft')).toBe(true);
  });

  it('keeps a typed value and sends it in the draft save when the section changes', async () => {
    const user = userEvent.setup();
    renderRunner(emptyAnswers(), { section: 'start', step: 0 });
    await user.type(await screen.findByRole('textbox'), 'Hello');
    expect(screen.getByRole('textbox')).toHaveValue('Hello');
    await user.click(screen.getByRole('button', { name: 'Next' }));
    await screen.findByRole('group', { name: 'Services' });
    const call = mocked.mock.calls.find(([url]) => url === '/api/forms/f1/draft');
    expect(JSON.parse(String(call?.[1]?.body)).data.start.main.note).toBe('Hello');
  });

  it('shows every step of a section on one page, then moves on as a whole', async () => {
    const user = userEvent.setup();
    const modules = testModules();
    modules['shared-start'] = {
      ...modules['shared-start'],
      steps: [
        ...modules['shared-start'].steps,
        { id: 'second', title: 'Second', fields: [{ id: 'extra', type: 'text', label: 'Extra', validation: { required: false } }] },
      ],
    } as (typeof modules)[string];
    renderRunner(answersWith({ start: filled() }), { section: 'start', step: 0 }, modules);
    expect(await screen.findByRole('heading', { level: 3, name: 'Main' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 3, name: 'Second' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Next' }));
    expect(await screen.findByRole('group', { name: 'Services' })).toBeInTheDocument();
  });

  it('lists one outline entry per build page under Start, Services and Finish', async () => {
    renderRunner(withBuilds(overmold), { section: 'start', step: 0 });
    await screen.findByRole('heading', { level: 2, name: 'Shared Start' });
    const outline = screen.getAllByRole('navigation', { name: 'Build sheet sections' })[0];
    const groups = [...outline.querySelectorAll('h3')].map((h) => h.textContent);
    expect(groups).toEqual(['Start', 'Services', 'Finish']);
    expect(screen.getAllByRole('button', { name: /^Overmold 1,/ })).toHaveLength(1);
    expect(screen.queryByRole('button', { name: /^Wire Bond,/ })).not.toBeInTheDocument();
  });

  it('resumes at a visible section when the saved position is no longer in the order', async () => {
    renderRunner(answersWith({ start: filled() }), { section: 'build:gone:dieInfo', step: 0 });
    expect(await screen.findByRole('group', { name: 'Services' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Overmold 1' })).not.toBeInTheDocument();
  });

  it('lands on a visible section after the build being viewed is removed', async () => {
    const user = userEvent.setup();
    renderRunner(withBuilds(overmold), { section: 'build:b1:dieInfo', step: 0 });
    await screen.findByRole('heading', { name: 'Overmold 1' });
    await user.click(screen.getByRole('button', { name: /^Services and builds,/ }));
    await user.click(await screen.findByRole('checkbox', { name: 'Overmold' }));
    expect(await screen.findByRole('group', { name: 'Services' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Overmold 1' })).not.toBeInTheDocument();
  });

  it('adds a build from the add-another step and asks for its name and die arrival', async () => {
    const user = userEvent.setup();
    renderRunner(withBuilds(standard), { section: 'addBuild', step: 0 });
    await user.click(await screen.findByRole('button', { name: 'Add a Overmold build' }));
    const names = await screen.findAllByLabelText('Build name');
    expect(names.map((input) => (input as HTMLInputElement).value)).toEqual([standard.name, '']);
    expect(screen.getAllByLabelText('How will the die arrive?')).toHaveLength(2);
  });

  it('continues from add-another to the ending section', async () => {
    const user = userEvent.setup();
    renderRunner(withBuilds(standard), { section: 'addBuild', step: 0 });
    await user.click(await screen.findByRole('button', { name: 'Continue' }));
    expect(await screen.findByRole('heading', { name: 'Shared Ending' })).toBeInTheDocument();
  });

  it('advances from ending to review without showing Submit on ending', async () => {
    const user = userEvent.setup();
    renderRunner(answersWith({ ending: filled() }), { section: 'ending', step: 0 });
    expect(await screen.findByRole('heading', { name: 'Shared Ending' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Submit' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Review' }));
    const heading = await screen.findByRole('heading', { name: 'Review and submit' });
    expect(heading).toBeInTheDocument();
    expect(document.activeElement).toBe(heading);
  });

  it('navigates back to the selected section when Edit is clicked on the review screen', async () => {
    const user = userEvent.setup();
    renderRunner(withBuilds(overmold), { section: 'review', step: 0 });
    await screen.findByRole('heading', { name: 'Review and submit' });
    await user.click(screen.getByRole('button', { name: 'Edit Shared Start' }));
    expect(await screen.findByRole('heading', { name: 'Shared Start' })).toBeInTheDocument();
  });

  it('jumps to the first section with blocking errors on submit and flags sections with errors', async () => {
    const user = userEvent.setup();
    renderRunner(answersWith({ ending: filled() }), { section: 'review', step: 0 });
    await user.click(await screen.findByRole('button', { name: 'Submit' }));
    expect(await screen.findByText('Some sections need attention.')).toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'Services' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Shared Start, Needs attention, has errors' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Services and builds, Needs attention, has errors' })).toBeInTheDocument();
  });

  it('keeps blank non-branching required fields calm on Next and allows submit', async () => {
    const user = userEvent.setup();
    renderRunner(answersWith({ services: { waferPrep: true } }), { section: 'start', step: 0 });
    await screen.findByRole('heading', { name: 'Shared Start' });
    // Leave Shared Start empty (non-branching required field) and click Next.
    await user.click(screen.getByRole('button', { name: 'Next' }));
    expect(await screen.findByRole('group', { name: 'Services' })).toBeInTheDocument();
    // Blank non-branching required fields stay calm rather than flagging every skipped step with "!".
    expect(screen.getByRole('button', { name: 'Shared Start, Not started' })).toBeInTheDocument();

    // Jump to Review and submit with non-branching entry errors across the order.
    await user.click(screen.getByRole('button', { name: /^Review and submit,/ }));
    await user.click(await screen.findByRole('button', { name: 'Submit' }));
    expect(await screen.findByText('Build sheet submitted.')).toBeInTheDocument();
  });

  it('blocks Next and Submit on an unanswered branching question and flags the section in the left rail', async () => {
    const user = userEvent.setup();
    const bga: Build = { id: 'b_bbbbbbbbbb', type: 'bgaFcCob', name: 'BGA 1', dieArrival: 'tape', modules: {} };
    renderRunner(answersWith({ builds: [bga] }), { section: 'build:b_bbbbbbbbbb:dieInfo', step: 0 });
    await screen.findByRole('heading', { name: 'BGA 1' });

    await user.click(screen.getByRole('button', { name: 'Next' }));
    expect(await screen.findByText('Assembly type is required')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'BGA 1' })).toBeInTheDocument();
    const bgaBtn = screen.getByRole('button', { name: 'BGA 1, Needs attention, has errors' });
    expect(bgaBtn).toHaveTextContent('!');

    // Jump to Review and try Submit: still blocked and jumps back to BGA 1.
    await user.click(screen.getByRole('button', { name: /^Review and submit,/ }));
    await user.click(await screen.findByRole('button', { name: 'Submit' }));
    expect(await screen.findByText('Some sections need attention.')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'BGA 1' })).toBeInTheDocument();
  });

  it('stays on the review screen when the order fails the envelope check', async () => {
    const user = userEvent.setup();
    const longName = { ...overmold, name: 'x'.repeat(61) };
    renderRunner(answersWith({ ending: filled(), builds: [longName] }), { section: 'review', step: 0 });
    await user.click(await screen.findByRole('button', { name: 'Submit' }));
    expect(await screen.findByText('Some sections need attention.')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Review and submit' })).toBeInTheDocument();
  });

  it('posts a complete order and shows the success message', async () => {
    const user = userEvent.setup();
    const answers = answersWith({
      start: filled(),
      furnished: filled(),
      services: { waferPrep: true },
      waferPrep: filled(),
      ending: filled(),
    });
    renderRunner(answers, { section: 'review', step: 0 });
    await user.click(await screen.findByRole('button', { name: 'Submit' }));
    expect(await screen.findByText('Build sheet submitted.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Submit' })).not.toBeInTheDocument();
    const call = mocked.mock.calls.find(([url]) => url === '/api/forms/f1/submit');
    expect(JSON.parse(String(call?.[1]?.body))).toEqual({ data: answers, pins: { 'shared-start': 1 } });
  });

  it('stops autosaving once the order is submitted', async () => {
    vi.useFakeTimers();
    try {
      renderRunner(
        answersWith({ start: filled(), furnished: filled(), services: { waferPrep: true }, waferPrep: filled(), ending: filled() }),
        { section: 'review', step: 0 },
      );
      await flushPromises();
      fireEvent.click(screen.getByRole('button', { name: 'Submit' }));
      await flushPromises();
      expect(screen.getByText('Build sheet submitted.')).toBeInTheDocument();
      mocked.mockClear();
      await act(async () => {
        vi.advanceTimersByTime(30000);
      });
      expect(mocked.mock.calls.some(([url]) => url === '/api/forms/f1/draft')).toBe(false);
    } finally {
      vi.useRealTimers();
    }
  });

  it('shows the server error when submit fails', async () => {
    const user = userEvent.setup();
    submitReply = reply(409, { error: 'Build sheet is locked' });
    renderRunner(answersWith({ start: filled(), furnished: filled(), services: { waferPrep: true }, waferPrep: filled(), ending: filled() }), { section: 'review', step: 0 });
    await user.click(await screen.findByRole('button', { name: 'Submit' }));
    expect(await screen.findByText('Build sheet is locked')).toBeInTheDocument();
  });

  it('shows the fallback message when submit fails without an error body', async () => {
    const user = userEvent.setup();
    submitReply = reply(500, {});
    renderRunner(answersWith({ start: filled(), furnished: filled(), services: { waferPrep: true }, waferPrep: filled(), ending: filled() }), { section: 'review', step: 0 });
    await user.click(await screen.findByRole('button', { name: 'Submit' }));
    expect(await screen.findByText('Failed to submit the build sheet')).toBeInTheDocument();
  });

  it('shows the fallback message when the submit request fails', async () => {
    const user = userEvent.setup();
    submitError = new Error('offline');
    renderRunner(answersWith({ start: filled(), furnished: filled(), services: { waferPrep: true }, waferPrep: filled(), ending: filled() }), { section: 'review', step: 0 });
    await user.click(await screen.findByRole('button', { name: 'Submit' }));
    expect(await screen.findByText('Failed to submit the build sheet')).toBeInTheDocument();
  });

  it('shows a save error when the draft cannot be saved', async () => {
    const user = userEvent.setup();
    draftReply = reply(500);
    renderRunner(startDoneAnswers(), { section: 'start', step: 0 });
    await user.click(await screen.findByRole('button', { name: 'Next' }));
    expect(await screen.findByText('Failed to save draft')).toBeInTheDocument();
  });
});

function startDoneAnswers(): FlowAnswers {
  return answersWith({ start: filled() });
}
