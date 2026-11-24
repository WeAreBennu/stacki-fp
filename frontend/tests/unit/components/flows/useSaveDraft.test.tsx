import { describe, it, expect, vi } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import { useSaveDraft } from '@/components/flows/useSaveDraft';

function setup(saved: boolean) {
  const save = vi.fn().mockResolvedValue(saved);
  const onSaved = vi.fn();
  const hook = renderHook(() => useSaveDraft(save, onSaved));
  const alert = document.createElement('div');
  alert.tabIndex = -1;
  document.body.appendChild(alert);
  hook.result.current.errorRef.current = alert;
  return { save, onSaved, hook, alert };
}

describe('useSaveDraft', () => {
  it('saves at once, then leaves, and stays busy so it cannot run twice', async () => {
    const { save, onSaved, hook } = setup(true);
    await act(async () => {
      await hook.result.current.saveDraft.save();
    });
    expect(save).toHaveBeenCalledTimes(1);
    expect(onSaved).toHaveBeenCalledTimes(1);
    expect(hook.result.current.saveDraft.saving).toBe(true);
  });

  it('stays on the page and moves focus to the error when the save fails', async () => {
    const { onSaved, hook, alert } = setup(false);
    await act(async () => {
      await hook.result.current.saveDraft.save();
    });
    expect(onSaved).not.toHaveBeenCalled();
    expect(hook.result.current.saveDraft.saving).toBe(false);
    expect(alert).toHaveFocus();
  });

  it('shows the button busy while the save is in flight', async () => {
    let finish: (ok: boolean) => void = () => {};
    const save = vi.fn(() => new Promise<boolean>((resolve) => { finish = resolve; }));
    const hook = renderHook(() => useSaveDraft(save, vi.fn()));
    let pending: void | Promise<void>;
    act(() => {
      pending = hook.result.current.saveDraft.save();
    });
    expect(hook.result.current.saveDraft.saving).toBe(true);
    await act(async () => {
      finish(false);
      await pending;
    });
    expect(hook.result.current.saveDraft.saving).toBe(false);
  });
});
