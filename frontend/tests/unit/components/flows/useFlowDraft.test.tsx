import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';

vi.mock('@/lib/db/authFetch', () => ({ authFetch: vi.fn() }));

import { authFetch } from '@/lib/db/authFetch';
import { useFlowDraft } from '@/components/flows/useFlowDraft';
import { testModules, answersWith } from '../../lib/flows/fixtures';
import type { FlowLoad } from '@/components/flows/useFlowLoad';

const mocked = vi.mocked(authFetch);

function makeLoad(): FlowLoad {
  return {
    formId: 'f1',
    name: 'Build',
    modules: testModules(),
    pins: { 'bga-package': 2 },
    answers: answersWith({}),
    position: null,
  };
}

beforeEach(() => {
  mocked.mockReset();
  mocked.mockResolvedValue({ ok: true } as Response);
});

afterEach(() => {
  vi.useRealTimers();
});

describe('useFlowDraft', () => {
  it('starts at the resumed position and with the loaded answers', () => {
    const load = makeLoad();
    const { result } = renderHook(() => useFlowDraft(load, 0));
    expect(result.current.answers).toEqual(load.answers);
    expect(result.current.position).toEqual({ section: 'start', step: 0 });
    expect(result.current.saving).toBe(false);
    expect(result.current.lastSavedAt).toBeNull();
    expect(result.current.error).toBeNull();
  });

  it('updates answers and position through the setters', () => {
    const { result } = renderHook(() => useFlowDraft(makeLoad(), 0));
    const next = answersWith({ services: { waferPrep: true } });
    act(() => {
      result.current.setAnswers(next);
      result.current.setPosition({ section: 'services', step: 1 });
    });
    expect(result.current.answers).toEqual(next);
    expect(result.current.position).toEqual({ section: 'services', step: 1 });
  });

  it('posts the exact body and records the save time', async () => {
    const load = makeLoad();
    const { result } = renderHook(() => useFlowDraft(load, 0));
    let saved: boolean | undefined;
    await act(async () => {
      saved = await result.current.saveNow();
    });
    expect(saved).toBe(true);
    expect(mocked).toHaveBeenCalledWith('/api/forms/f1/draft', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ data: load.answers, position: { section: 'start', step: 0 }, pins: load.pins }),
    });
    expect(result.current.lastSavedAt).not.toBeNull();
    expect(result.current.saving).toBe(false);
  });

  it('sets error when the save response is not ok', async () => {
    mocked.mockResolvedValue({ ok: false } as Response);
    const { result } = renderHook(() => useFlowDraft(makeLoad(), 0));
    let saved: boolean | undefined;
    await act(async () => {
      saved = await result.current.saveNow();
    });
    expect(saved).toBe(false);
    expect(result.current.error).toBe('Failed to save draft');
    expect(result.current.lastSavedAt).toBeNull();
  });

  it('sets error when the request throws', async () => {
    mocked.mockRejectedValue('offline');
    const { result } = renderHook(() => useFlowDraft(makeLoad(), 0));
    await act(async () => {
      await result.current.saveNow();
    });
    expect(result.current.error).toBe('Failed to save draft');
  });

  it('autosaves after each interval using fake timers', async () => {
    vi.useFakeTimers();
    renderHook(() => useFlowDraft(makeLoad(), 30000));
    expect(mocked).not.toHaveBeenCalled();
    await act(async () => {
      vi.advanceTimersByTime(30000);
    });
    expect(mocked).toHaveBeenCalledTimes(1);
    await act(async () => {
      vi.advanceTimersByTime(30000);
    });
    expect(mocked).toHaveBeenCalledTimes(2);
  });

  it('does not autosave when the interval is 0', async () => {
    vi.useFakeTimers();
    renderHook(() => useFlowDraft(makeLoad(), 0));
    await act(async () => {
      vi.advanceTimersByTime(90000);
    });
    expect(mocked).not.toHaveBeenCalled();
  });
});
