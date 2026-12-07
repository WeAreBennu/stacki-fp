// The issue and issued-key dialogs on their own: validation, refusals, copy.
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

const { authFetch } = vi.hoisted(() => ({ authFetch: vi.fn() }));
vi.mock('@/lib/db/authFetch', () => ({ authFetch }));

import { IssueApiKeyDialog } from '@/components/admin/apiKeys/IssueApiKeyDialog';
import { IssuedKeyDialog } from '@/components/admin/apiKeys/IssuedKeyDialog';
import { RevokeApiKeyDialog } from '@/components/admin/apiKeys/RevokeApiKeyDialog';
import { KEY } from '../../../lib/apiKeys/fakeApiKeyStore';

const reply = (body: unknown, ok = true, status = ok ? 200 : 400) => ({ ok, status, json: async () => body });

beforeEach(() => vi.clearAllMocks());

describe('IssueApiKeyDialog', () => {
  it('asks for a name before sending', async () => {
    render(<IssueApiKeyDialog onCancel={vi.fn()} onIssued={vi.fn()} />);
    await userEvent.click(screen.getByRole('button', { name: 'Issue key' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Name is required');
    expect(authFetch).not.toHaveBeenCalled();
  });

  it('shows the field error the server names, or its message', async () => {
    render(<IssueApiKeyDialog onCancel={vi.fn()} onIssued={vi.fn()} />);
    await userEvent.type(screen.getByRole('textbox', { name: 'Name' }), 'ERP');
    authFetch.mockResolvedValueOnce(reply({ error: 'Validation failed', details: [{ path: ['name'], message: 'Too long' }] }, false));
    await userEvent.click(screen.getByRole('button', { name: 'Issue key' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Too long');

    authFetch.mockResolvedValueOnce(reply({ error: 'Forbidden' }, false, 403));
    await userEvent.click(screen.getByRole('button', { name: 'Issue key' }));
    expect(await screen.findByText('Forbidden')).toBeInTheDocument();
  });

  it('closes on Escape', async () => {
    const onCancel = vi.fn();
    render(<IssueApiKeyDialog onCancel={onCancel} onIssued={vi.fn()} />);
    await userEvent.keyboard('{Escape}');
    expect(onCancel).toHaveBeenCalled();
  });
});

describe('RevokeApiKeyDialog', () => {
  it('closes on Escape, but not while revoking', async () => {
    const onCancel = vi.fn();
    const { rerender } = render(<RevokeApiKeyDialog name="ERP" revoking onCancel={onCancel} onConfirm={vi.fn()} />);
    expect(screen.getByRole('button', { name: 'Revoking...' })).toBeDisabled();
    await userEvent.keyboard('{Escape}');
    expect(onCancel).not.toHaveBeenCalled();
    rerender(<RevokeApiKeyDialog name="ERP" revoking={false} onCancel={onCancel} onConfirm={vi.fn()} />);
    await userEvent.keyboard('{Escape}');
    expect(onCancel).toHaveBeenCalled();
  });
});

describe('IssuedKeyDialog', () => {
  const issued = { key: KEY, secret: 'qpk_the-secret' };

  it('copies the secret and says so', async () => {
    const writeText = vi.fn(async () => undefined);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    render(<IssuedKeyDialog issued={issued} onDone={vi.fn()} />);
    await userEvent.click(screen.getByRole('button', { name: 'Copy key' }));
    expect(writeText).toHaveBeenCalledWith('qpk_the-secret');
    expect(await screen.findByText('Copied to the clipboard')).toBeInTheDocument();
  });

  it('says nothing when the clipboard refuses, and closes on Escape', async () => {
    const writeText = vi.fn(async () => {
      throw new Error('denied');
    });
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    const onDone = vi.fn();
    render(<IssuedKeyDialog issued={issued} onDone={onDone} />);
    await userEvent.click(screen.getByRole('button', { name: 'Copy key' }));
    expect(screen.queryByText('Copied to the clipboard')).not.toBeInTheDocument();
    await userEvent.keyboard('{Escape}');
    expect(onDone).toHaveBeenCalled();
  });
});
