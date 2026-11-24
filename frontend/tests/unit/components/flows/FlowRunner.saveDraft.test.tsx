import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { authFetch } from '@/lib/db/authFetch';
import { FlowRunner } from '@/components/flows/FlowRunner';
import type { FlowPosition } from '@/lib/flows/types';
import { answersWith, testModules } from '../../lib/flows/fixtures';

vi.mock('@/lib/db/authFetch', () => ({ authFetch: vi.fn() }));

const mocked = vi.mocked(authFetch);
const reply = (status: number, body: unknown = {}) =>
  ({ ok: status < 400, status, json: async () => body }) as unknown as Response;

let draftStatus: number;

beforeEach(() => {
  mocked.mockReset();
  draftStatus = 200;
  mocked.mockImplementation(async (url: string) => {
    if (url === '/api/flows/build-sheet') {
      return reply(200, {
        formId: 'f1', name: 'QP Build Sheet', modules: testModules(), pins: {},
        answers: answersWith({ start: { main: { note: 'Kept' } } }), position: currentPosition,
      });
    }
    return reply(draftStatus);
  });
});

let currentPosition: FlowPosition = { section: 'start', step: 0 };

function renderRunner(position: FlowPosition) {
  currentPosition = position;
  const onDraftSaved = vi.fn();
  render(<FlowRunner onDraftSaved={onDraftSaved} />);
  return onDraftSaved;
}

const draftCalls = () => mocked.mock.calls.filter(([url]) => url === '/api/forms/f1/draft');

describe('FlowRunner Save Draft', () => {
  it('saves the draft at once from a page, then leaves the runner', async () => {
    const onDraftSaved = renderRunner({ section: 'start', step: 0 });
    expect(screen.queryByRole('button', { name: 'Back' })).not.toBeInTheDocument();
    await userEvent.click(await screen.findByRole('button', { name: 'Save Draft' }));
    await waitFor(() => expect(onDraftSaved).toHaveBeenCalledTimes(1));
    expect(draftCalls()).toHaveLength(1);
    expect(JSON.parse(String(draftCalls()[0][1]?.body)).data.start.main.note).toBe('Kept');
  });

  it('saves the draft from the services screen too', async () => {
    const onDraftSaved = renderRunner({ section: 'services', step: 0 });
    await screen.findByRole('group', { name: 'Services' });
    await userEvent.click(screen.getByRole('button', { name: 'Save Draft' }));
    await waitFor(() => expect(onDraftSaved).toHaveBeenCalledTimes(1));
  });

  it('stays on the page and focuses the error when the save fails', async () => {
    draftStatus = 500;
    const onDraftSaved = renderRunner({ section: 'start', step: 0 });
    await userEvent.click(await screen.findByRole('button', { name: 'Save Draft' }));
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Failed to save draft');
    await waitFor(() => expect(alert).toHaveFocus());
    expect(onDraftSaved).not.toHaveBeenCalled();
    expect(screen.getByRole('heading', { name: 'Shared Start' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Save Draft' })).toBeEnabled();
  });
});
