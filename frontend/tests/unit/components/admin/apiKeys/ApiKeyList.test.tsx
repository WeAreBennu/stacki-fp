// API keys page: list, issue (secret shown once), revoke.
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

const { authFetch } = vi.hoisted(() => ({ authFetch: vi.fn() }));
vi.mock('@/lib/db/authFetch', () => ({ authFetch }));
vi.mock('@/components/auth/RequireAuth', () => ({ RequireAuth: ({ children }: { children: React.ReactNode }) => children }));

import { ApiKeysPage } from '@/components/admin/apiKeys/ApiKeysPage';
import { KEY } from '../../../lib/apiKeys/fakeApiKeyStore';

const USED = { ...KEY, id: 'k2', name: 'Reports', last_used_at: '2026-12-03T08:00:00.000Z' };
const REVOKED = { ...KEY, id: 'k3', name: 'Old ERP', revoked_at: '2026-12-02T00:00:00.000Z' };
const reply = (body: unknown, ok = true, status = ok ? 200 : 400) => ({ ok, status, json: async () => body });

beforeEach(() => vi.clearAllMocks());

describe('ApiKeyList', () => {
  it('lists the keys with their prefix, last use and status, and offers Revoke only on active keys', async () => {
    authFetch.mockResolvedValueOnce(reply([KEY, USED, REVOKED]));
    render(<ApiKeysPage />);
    expect(screen.getByText('Loading API keys...')).toBeInTheDocument();
    const erp = await screen.findByRole('row', { name: /QP ERP/ });
    expect(within(erp).getByText('qpk_AAAAAAAA...')).toBeInTheDocument();
    expect(within(erp).getByText('Never')).toBeInTheDocument();
    expect(within(erp).getByText('Active')).toBeInTheDocument();
    expect(screen.getByText('3 keys · 2 active')).toBeInTheDocument();
    expect(within(screen.getByRole('row', { name: /Reports/ })).queryByText('Never')).not.toBeInTheDocument();
    const old = screen.getByRole('row', { name: /Old ERP/ });
    expect(within(old).getByText(/^Revoked /)).toBeInTheDocument();
    expect(within(old).queryByRole('button')).not.toBeInTheDocument();
  });

  it('says when there are no keys, and shows why the list could not load', async () => {
    authFetch.mockResolvedValueOnce(reply([]));
    const { unmount } = render(<ApiKeysPage />);
    expect(await screen.findByText('No API keys yet.')).toBeInTheDocument();
    unmount();
    authFetch.mockResolvedValueOnce(reply({ error: 'Forbidden' }, false, 403));
    render(<ApiKeysPage />);
    expect(await screen.findByRole('alert')).toHaveTextContent('Forbidden');
  });

  it('issues a key, shows the secret once, and reloads the list', async () => {
    authFetch.mockResolvedValueOnce(reply([]));
    render(<ApiKeysPage />);
    await userEvent.click(await screen.findByRole('button', { name: 'Issue key' }));
    const dialog = screen.getByRole('dialog', { name: 'Issue API key' });
    await userEvent.type(within(dialog).getByRole('textbox', { name: 'Name' }), ' QP ERP ');
    authFetch.mockResolvedValueOnce(reply({ key: KEY, secret: 'qpk_the-secret' }, true, 201)).mockResolvedValueOnce(reply([KEY]));
    await userEvent.click(within(dialog).getByRole('button', { name: 'Issue key' }));

    const shown = await screen.findByRole('dialog', { name: 'Copy the key now' });
    expect(within(shown).getByLabelText('API key')).toHaveTextContent('qpk_the-secret');
    expect(authFetch).toHaveBeenCalledWith('/api/api-keys', expect.objectContaining({ body: '{"name":"QP ERP"}' }));
    expect(screen.getByText('Issued QP ERP')).toBeInTheDocument();
    await userEvent.click(within(shown).getByRole('button', { name: 'Done' }));
    expect(screen.queryByText('qpk_the-secret')).not.toBeInTheDocument();
    expect(await screen.findByRole('row', { name: /QP ERP/ })).toBeInTheDocument();
  });

  it('cancels issuing', async () => {
    authFetch.mockResolvedValueOnce(reply([]));
    render(<ApiKeysPage />);
    await userEvent.click(await screen.findByRole('button', { name: 'Issue key' }));
    await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('revokes a key after confirming, and reloads the list', async () => {
    authFetch.mockResolvedValueOnce(reply([KEY]));
    render(<ApiKeysPage />);
    await userEvent.click(await screen.findByRole('button', { name: 'Revoke QP ERP' }));
    const dialog = screen.getByRole('dialog', { name: 'Revoke this key?' });
    authFetch.mockResolvedValueOnce(reply({ ...KEY, revoked_at: '2026-12-07T12:00:00.000Z' })).mockResolvedValueOnce(reply([REVOKED]));
    await userEvent.click(within(dialog).getByRole('button', { name: 'Revoke key' }));
    expect(await screen.findByText('Revoked QP ERP')).toBeInTheDocument();
    expect(authFetch).toHaveBeenCalledWith(`/api/api-keys/${KEY.id}`, { method: 'DELETE' });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('shows why a revoke failed, and lets the admin cancel one', async () => {
    authFetch.mockResolvedValueOnce(reply([KEY]));
    render(<ApiKeysPage />);
    await userEvent.click(await screen.findByRole('button', { name: 'Revoke QP ERP' }));
    await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Revoke QP ERP' }));
    authFetch.mockResolvedValueOnce(reply({ error: 'This API key is already revoked' }, false, 409));
    await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Revoke key' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('This API key is already revoked');
  });
});
