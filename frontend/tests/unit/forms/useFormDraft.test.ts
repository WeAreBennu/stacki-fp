import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useFormDraft } from '@/components/forms/useFormDraft';
import type { FormDraft } from '@/lib/forms/types';

vi.mock('@/lib/db/supabase', () => ({
  supabase: {
    auth: {
      getSession: vi.fn().mockResolvedValue({
        data: { session: { access_token: 'test-token' } },
      }),
    },
  },
}));

beforeEach(() => {
  vi.stubGlobal('fetch', vi.fn());
});

const draft: FormDraft = {
  id: 'draft_1',
  form_id: 'form_1',
  user_id: 'user_1',
  current_step: 2,
  completed_steps: [0, 1],
  data: { step_1: { name: 'Ada' } },
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
  last_saved_at: '2026-01-01T00:00:00Z',
};

describe('useFormDraft', () => {
  it('initializes form data and current step from an existing draft', () => {
    const { result } = renderHook(() => useFormDraft('form_1', draft));

    expect(result.current.currentStep).toBe(2);
    expect(result.current.formData).toEqual({ step_1: { name: 'Ada' } });
  });

  it('starts empty with no draft', () => {
    const { result } = renderHook(() => useFormDraft('form_1'));

    expect(result.current.currentStep).toBe(0);
    expect(result.current.formData).toEqual({});
  });

  it('saves the current step and data via the draft API', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true });
    vi.stubGlobal('fetch', fetchMock);

    const { result } = renderHook(() => useFormDraft('form_1', draft));

    await act(async () => {
      await result.current.saveNow();
    });

    expect(fetchMock).toHaveBeenCalledWith('/api/forms/form_1/draft', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer test-token',
      },
      body: JSON.stringify({ current_step: 2, data: { step_1: { name: 'Ada' } } }),
    });
    expect(result.current.saving).toBe(false);
    expect(result.current.lastSavedAt).not.toBeNull();
  });

  it('sets an error when the save request fails', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false }));

    const { result } = renderHook(() => useFormDraft('form_1', draft));

    await act(async () => {
      await result.current.saveNow();
    });

    expect(result.current.error).toBe('Failed to save draft');
  });

  it('sets an error and skips the request when there is no active session', async () => {
    const { supabase } = await import('@/lib/db/supabase');
    vi.mocked(supabase.auth.getSession).mockResolvedValueOnce({ data: { session: null } } as any);
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);

    const { result } = renderHook(() => useFormDraft('form_1', draft));

    await act(async () => {
      await result.current.saveNow();
    });

    expect(fetchMock).not.toHaveBeenCalled();
    expect(result.current.error).toBe('You must be signed in to save a draft');
  });

  it('merges a field value into the current step data without clobbering siblings', () => {
    const { result } = renderHook(() => useFormDraft('form_1', draft));

    act(() => result.current.setFieldValue('step_1', 'age', 30));

    expect(result.current.formData).toEqual({ step_1: { name: 'Ada', age: 30 } });
  });

  it('autosaves after the configured interval elapses', async () => {
    vi.useFakeTimers();
    const fetchMock = vi.fn().mockResolvedValue({ ok: true });
    vi.stubGlobal('fetch', fetchMock);

    renderHook(() => useFormDraft('form_1', draft, 30000));

    await act(async () => {
      await vi.advanceTimersByTimeAsync(30000);
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    vi.useRealTimers();
  });

  it('does not schedule autosave when autoSaveInterval is 0', async () => {
    vi.useFakeTimers();
    const fetchMock = vi.fn().mockResolvedValue({ ok: true });
    vi.stubGlobal('fetch', fetchMock);

    renderHook(() => useFormDraft('form_1', draft, 0));

    await act(async () => {
      await vi.advanceTimersByTimeAsync(60000);
    });

    expect(fetchMock).not.toHaveBeenCalled();
    vi.useRealTimers();
  });

  it('falls back to a generic message when a non-Error is thrown', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockRejectedValue('network down')
    );

    const { result } = renderHook(() => useFormDraft('form_1', draft));

    await act(async () => {
      await result.current.saveNow();
    });

    expect(result.current.error).toBe('Failed to save draft');
  });
});
