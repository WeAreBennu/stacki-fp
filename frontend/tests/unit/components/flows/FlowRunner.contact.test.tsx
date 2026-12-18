// "Save these changes to my account" on the build sheet (#125): offered when
// the header's phone or secondary contact differ from the account, saved
// through PUT /api/profile/contact before the order is sent.
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { authFetch } from '@/lib/db/authFetch';
import { FlowRunner } from '@/components/flows/FlowRunner';
import { EMPTY_CONTACT } from '@/lib/validation/accountContact';
import type { FlowAnswers } from '@/lib/flows/types';
import { answersWith, testModules } from '../../lib/flows/fixtures';

vi.mock('@/lib/db/authFetch', () => ({ authFetch: vi.fn() }));
const mocked = vi.mocked(authFetch);

const filled = { note: 'Done' };
const saved = { ...EMPTY_CONTACT, phone: '+1 111' };
const LABEL = 'Save these changes to my account';
const reply = (status: number, body: unknown = {}) => ({ ok: status < 400, status, json: async () => body }) as unknown as Response;
const order = (contacts: Record<string, unknown>): FlowAnswers =>
  answersWith({ start: { main: filled, contacts }, furnished: { main: filled }, services: { waferPrep: true }, waferPrep: { main: filled }, ending: { main: filled } });

// The start module with a Contacts step holding the user's contact fields, as the real one has.
function modules() {
  const all = testModules();
  const start = all['shared-start'];
  const contacts = {
    id: 'contacts',
    title: 'Contacts',
    fields: [
      { id: 'your_name', type: 'text', label: 'Your name', validation: { required: false } },
      { id: 'your_email', type: 'email', label: 'Your email', validation: { required: false } },
      { id: 'your_phone', type: 'tel', label: 'Your phone', validation: { required: false } },
    ],
  };
  return { ...all, 'shared-start': { ...start, steps: [...start.steps, contacts] } };
}

let contactReply: Response;
beforeEach(() => {
  mocked.mockReset();
  contactReply = reply(200);
});

function renderRunner(answers: FlowAnswers, accountContact: unknown = saved) {
  mocked.mockImplementation(async (url: string) => {
    if (url === '/api/flows/build-sheet') {
      return reply(200, { formId: 'f1', name: 'QP Build Sheet', modules: modules(), pins: { 'shared-start': 1 }, answers, position: { section: 'review', step: 0 }, accountContact });
    }
    if (url === '/api/profile/contact') return contactReply;
    return reply(200);
  });
  render(<FlowRunner onDraftSaved={vi.fn()} />);
  return screen.findByRole('button', { name: 'Submit' });
}

const calls = (url: string) => mocked.mock.calls.filter(([called]) => called === url);

describe('FlowRunner: save these changes to my account', () => {
  it('is not offered when only your_name or your_email is edited on the build sheet (#222)', async () => {
    const user = userEvent.setup();
    const submit = await renderRunner(order({ your_name: 'Other Person', your_email: 'other@acme.example', your_phone: '+1 111' }));
    expect(screen.queryByRole('checkbox', { name: LABEL })).not.toBeInTheDocument();
    await user.click(submit);
    expect(await screen.findByText('Build sheet submitted.')).toBeInTheDocument();
    expect(calls('/api/profile/contact')).toHaveLength(0);
  });

  it('is not offered while the header matches the account', async () => {
    await renderRunner(order({ your_phone: '+1 111' }));
    expect(screen.queryByRole('checkbox', { name: LABEL })).not.toBeInTheDocument();
  });

  it('is not offered without a saved account contact', async () => {
    await renderRunner(order({ your_phone: '+1 999' }), null);
    expect(screen.queryByRole('checkbox', { name: LABEL })).not.toBeInTheDocument();
  });

  it('submits without touching the account when left unticked', async () => {
    const user = userEvent.setup();
    await user.click(await renderRunner(order({ your_phone: '+1 999' })));
    expect(await screen.findByText('Build sheet submitted.')).toBeInTheDocument();
    expect(calls('/api/profile/contact')).toHaveLength(0);
  });

  it('saves the header values to the account, then submits, when ticked', async () => {
    const user = userEvent.setup();
    const submit = await renderRunner(order({ your_phone: '+1 999' }));
    await user.click(screen.getByRole('checkbox', { name: LABEL }));
    await user.click(submit);
    expect(await screen.findByText('Build sheet submitted.')).toBeInTheDocument();
    const [[, init]] = calls('/api/profile/contact');
    expect(init?.method).toBe('PUT');
    expect(JSON.parse(String(init?.body))).toEqual({ ...saved, phone: '+1 999' });
  });

  it('does not submit when the account save fails', async () => {
    const user = userEvent.setup();
    contactReply = reply(500);
    const submit = await renderRunner(order({ your_phone: '+1 999' }));
    await user.click(screen.getByRole('checkbox', { name: LABEL }));
    await user.click(submit);
    expect(await screen.findByText(/could not be saved to your account/)).toBeInTheDocument();
    expect(calls('/api/forms/f1/submit')).toHaveLength(0);
  });

  it('does not submit values the account would refuse, and says how to go on', async () => {
    const user = userEvent.setup();
    const submit = await renderRunner(order({ your_phone: 'x'.repeat(51) }));
    await user.click(screen.getByRole('checkbox', { name: LABEL }));
    await user.click(submit);
    expect(await screen.findByText(/not valid for your account: Must be 50 characters or fewer/)).toBeInTheDocument();
    expect(calls('/api/profile/contact')).toHaveLength(0);
    expect(calls('/api/forms/f1/submit')).toHaveLength(0);
  });

  it('lets the box be unticked again', async () => {
    const user = userEvent.setup();
    const submit = await renderRunner(order({ your_phone: '+1 999' }));
    const box = screen.getByRole('checkbox', { name: LABEL });
    await user.click(box);
    await user.click(box);
    await user.click(submit);
    expect(await screen.findByText('Build sheet submitted.')).toBeInTheDocument();
    expect(calls('/api/profile/contact')).toHaveLength(0);
  });
});
