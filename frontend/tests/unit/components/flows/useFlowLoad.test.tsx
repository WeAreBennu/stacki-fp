import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';

vi.mock('@/lib/db/authFetch', () => ({ authFetch: vi.fn() }));

import { authFetch } from '@/lib/db/authFetch';
import { useFlowLoad } from '@/components/flows/useFlowLoad';

const mocked = vi.mocked(authFetch);

beforeEach(() => {
  mocked.mockReset();
});

describe('useFlowLoad', () => {
  it('starts loading, then is ready with the loaded flow', async () => {
    const data = { formId: 'f1', name: 'Build', modules: {}, pins: {}, answers: {}, position: null };
    mocked.mockResolvedValue({ ok: true, json: async () => data } as unknown as Response);
    const { result } = renderHook(() => useFlowLoad());
    expect(result.current).toEqual({ state: 'loading' });
    await waitFor(() => expect(result.current).toEqual({ state: 'ready', data }));
    expect(mocked).toHaveBeenCalledWith('/api/flows/build-sheet');
  });

  it('shows the response error message on 409', async () => {
    mocked.mockResolvedValue({
      ok: false,
      status: 409,
      json: async () => ({ error: 'Build sheet is being edited' }),
    } as unknown as Response);
    const { result } = renderHook(() => useFlowLoad());
    await waitFor(() =>
      expect(result.current).toEqual({ state: 'error', message: 'Build sheet is being edited' }),
    );
  });

  it('shows the message to contact QP when the client has no company (403, #199)', async () => {
    const message = 'Your account is not linked to a company. Contact QP.';
    mocked.mockResolvedValue({ ok: false, status: 403, json: async () => ({ error: message }) } as unknown as Response);
    const { result } = renderHook(() => useFlowLoad());
    await waitFor(() => expect(result.current).toEqual({ state: 'error', message }));
  });

  it('shows the generic message on other non-ok responses', async () => {
    mocked.mockResolvedValue({ ok: false, status: 500, json: async () => ({}) } as unknown as Response);
    const { result } = renderHook(() => useFlowLoad());
    await waitFor(() =>
      expect(result.current).toEqual({ state: 'error', message: 'Failed to load the build sheet' }),
    );
  });

  it('shows the generic message when the request throws', async () => {
    mocked.mockRejectedValue(new Error('offline'));
    const { result } = renderHook(() => useFlowLoad());
    await waitFor(() =>
      expect(result.current).toEqual({ state: 'error', message: 'Failed to load the build sheet' }),
    );
  });

  it('ignores a response that arrives after unmount', async () => {
    let resolve!: (value: Response) => void;
    mocked.mockReturnValue(new Promise<Response>((r) => (resolve = r)));
    const { result, unmount } = renderHook(() => useFlowLoad());
    unmount();
    resolve({ ok: true, json: async () => ({}) } as unknown as Response);
    await Promise.resolve();
    expect(result.current).toEqual({ state: 'loading' });
  });
});
