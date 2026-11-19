import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { axe } from 'vitest-axe';

vi.mock('@/lib/db/authFetch', () => ({ authFetch: vi.fn() }));

import { authFetch } from '@/lib/db/authFetch';
import { InternalFieldsPanel } from '@/components/admin/InternalFieldsPanel';
import type { InternalDetail } from '@/lib/submissions/internalDetail';

const internal: InternalDetail = {
  data: { start: { qp_review: { signed_by: 'Ann' } } },
  version: 1,
  sections: [
    { path: 'start', title: 'Start', steps: [{ id: 'qp_review', title: 'QP review', fields: [{ id: 'signed_by', type: 'text', label: 'Signed by' }] }] },
    { path: 'build:b1:wireBond', title: 'Wire bond', group: 'Build A', steps: [{ id: 'bonding', title: 'Bonding', fields: [{ id: 'note', type: 'text', label: 'QP note' }] }] },
  ],
};

const reply = (status: number, body: unknown) =>
  vi.mocked(authFetch).mockResolvedValueOnce({ ok: status < 400, status, json: async () => body } as any);

beforeEach(() => vi.clearAllMocks());

describe('InternalFieldsPanel', () => {
  it('renders nothing when the order has no internal sections', () => {
    const { container } = render(<InternalFieldsPanel submissionId="s1" internal={{ data: {}, version: 0, sections: [] }} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('edits the values per section and saves them with a reason', async () => {
    const user = userEvent.setup();
    const { container } = render(<InternalFieldsPanel submissionId="s1" internal={internal} />);
    expect(screen.getByRole('heading', { name: 'Build A: Wire bond' })).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Signed by' })).toHaveValue('Ann');
    expect((await axe(container)).violations).toEqual([]);

    await user.type(screen.getByRole('textbox', { name: 'QP note' }), 'ok');
    await user.click(screen.getByRole('button', { name: 'Save internal fields' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Give a reason for this change.');
    expect(authFetch).not.toHaveBeenCalled();

    await user.type(screen.getByLabelText('Reason for this change'), 'Signed off');
    const saved = { data: { ...internal.data, 'build:b1:wireBond': { bonding: { note: 'ok' } } }, version: 2 };
    reply(200, { internal: saved });
    await user.click(screen.getByRole('button', { name: 'Save internal fields' }));
    expect(JSON.parse(vi.mocked(authFetch).mock.calls[0][1]!.body as string)).toEqual({
      data: saved.data, expected_version: 1, edit_reason: 'Signed off',
    });
    expect(vi.mocked(authFetch).mock.calls[0][0]).toBe('/api/submissions/s1/internal');
    expect(await screen.findByText('Internal fields saved.')).toBeInTheDocument();
    expect(screen.getByText(/Version 2/)).toBeInTheDocument();
    expect(screen.getByLabelText('Reason for this change')).toHaveValue('');
  });

  it('offers the current values after a conflict', async () => {
    const user = userEvent.setup();
    render(<InternalFieldsPanel submissionId="s1" internal={internal} />);
    await user.type(screen.getByLabelText('Reason for this change'), 'r');
    reply(409, { current: { data: { start: { qp_review: { signed_by: 'Bob' } } }, version: 3 } });
    await user.click(screen.getByRole('button', { name: 'Save internal fields' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Someone else changed the internal fields');
    await user.click(screen.getByRole('button', { name: 'Load their values' }));
    expect(screen.getByRole('textbox', { name: 'Signed by' })).toHaveValue('Bob');
    expect(screen.getByText(/Version 3/)).toBeInTheDocument();
  });

  it('shows the server error and a failed request', async () => {
    const user = userEvent.setup();
    render(<InternalFieldsPanel submissionId="s1" internal={internal} />);
    await user.type(screen.getByLabelText('Reason for this change'), 'r');
    reply(400, { error: 'Validation failed' });
    await user.click(screen.getByRole('button', { name: 'Save internal fields' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Validation failed');
    reply(500, {});
    await user.click(screen.getByRole('button', { name: 'Save internal fields' }));
    expect(await screen.findByText('Failed to save the internal fields')).toBeInTheDocument();
    vi.mocked(authFetch).mockRejectedValueOnce(new Error('offline'));
    await user.click(screen.getByRole('button', { name: 'Save internal fields' }));
    expect(await screen.findByText('offline')).toBeInTheDocument();
    vi.mocked(authFetch).mockRejectedValueOnce('weird');
    await user.click(screen.getByRole('button', { name: 'Save internal fields' }));
    expect(await screen.findByText('Failed to save the internal fields')).toBeInTheDocument();
  });
});
