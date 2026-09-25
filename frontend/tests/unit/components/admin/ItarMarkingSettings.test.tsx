import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

vi.mock('@/lib/db/authFetch', () => ({ authFetch: vi.fn() }));
vi.mock('@/components/auth/RequireAuth', () => ({ RequireAuth: ({ children }: any) => children }));

import { authFetch } from '@/lib/db/authFetch';
import { ItarMarkingSettings } from '@/components/admin/ItarMarkingSettings';
import { ItarMarkingSettingsPage } from '@/components/admin/ItarMarkingSettingsPage';
import { DEFAULT_ITAR_MARKING } from '@/lib/confidential/markingText';

const reply = (ok: boolean, body: unknown) => ({ ok, json: async () => body }) as any;
const box = () => screen.getByRole('textbox', { name: 'ITAR marking text' });

describe('ItarMarkingSettings', () => {
  beforeEach(() => vi.clearAllMocks());

  it('loads the saved marking into the editor and preview', async () => {
    vi.mocked(authFetch).mockResolvedValue(reply(true, { value: 'Saved marking' }));
    render(<ItarMarkingSettingsPage />);

    expect(await screen.findByRole('textbox', { name: 'ITAR marking text' })).toHaveValue('Saved marking');
    expect(box()).toHaveAccessibleDescription(/confidential field/);
    expect(screen.getByRole('note', { name: 'Export control notice' })).toHaveTextContent('Saved marking');
  });

  it('falls back to the standard wording when it cannot load', async () => {
    vi.mocked(authFetch).mockResolvedValue(reply(false, {}));
    render(<ItarMarkingSettings />);
    await waitFor(() => expect(box()).toHaveValue(DEFAULT_ITAR_MARKING));
    expect(screen.getByRole('status')).toHaveTextContent('Could not load');
  });

  it('saves an edit and confirms it', async () => {
    vi.mocked(authFetch).mockResolvedValueOnce(reply(true, { value: 'Old' })).mockResolvedValueOnce(reply(true, { value: 'New text' }));
    render(<ItarMarkingSettings />);
    await userEvent.clear(await screen.findByRole('textbox', { name: 'ITAR marking text' }));
    await userEvent.type(box(), 'New text');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByRole('status')).toHaveTextContent('Marking saved');
    const [url, init] = vi.mocked(authFetch).mock.calls[1];
    expect(url).toBe('/api/settings/itar-marking');
    expect(JSON.parse(init!.body as string)).toEqual({ value: 'New text' });
  });

  it('shows the server error, or a generic one, when saving fails', async () => {
    vi.mocked(authFetch)
      .mockResolvedValueOnce(reply(true, { value: 'Old' }))
      .mockResolvedValueOnce(reply(false, { error: 'Forbidden' }))
      .mockRejectedValueOnce(new Error('offline'));
    render(<ItarMarkingSettings />);
    const save = await screen.findByRole('button', { name: 'Save' });

    await userEvent.click(save);
    expect(await screen.findByRole('status')).toHaveTextContent('Forbidden');
    await userEvent.click(save);
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Failed to save marking'));
  });

  it('copes with a failed save whose reply is not JSON', async () => {
    vi.mocked(authFetch)
      .mockResolvedValueOnce(reply(true, { value: 'Old' }))
      .mockResolvedValueOnce({ ok: false, json: async () => { throw new Error('html'); } } as any);
    render(<ItarMarkingSettings />);
    await userEvent.click(await screen.findByRole('button', { name: 'Save' }));
    expect(await screen.findByRole('status')).toHaveTextContent('Failed to save marking');
  });

  it('can restore the standard wording, and will not save an empty marking', async () => {
    vi.mocked(authFetch).mockResolvedValue(reply(true, { value: 'Custom' }));
    render(<ItarMarkingSettings />);
    await userEvent.clear(await screen.findByRole('textbox', { name: 'ITAR marking text' }));
    expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled();

    await userEvent.click(screen.getByRole('button', { name: 'Use standard wording' }));
    expect(box()).toHaveValue(DEFAULT_ITAR_MARKING);
  });
});
