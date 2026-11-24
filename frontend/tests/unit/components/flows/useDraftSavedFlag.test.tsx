import { describe, it, expect, afterEach } from 'vitest';
import { renderHook } from '@testing-library/react';
import { useDraftSavedFlag } from '@/components/flows/useDraftSavedFlag';

afterEach(() => {
  window.history.replaceState(null, '', '/');
});

describe('useDraftSavedFlag', () => {
  it('is true after a draft save and clears the flag from the address', () => {
    window.history.replaceState(null, '', '/submissions?saved=draft');
    const { result } = renderHook(() => useDraftSavedFlag());
    expect(result.current).toBe(true);
    expect(window.location.search).toBe('');
    expect(window.location.pathname).toBe('/submissions');
  });

  it('is false on an ordinary visit and leaves the address alone', () => {
    window.history.replaceState(null, '', '/submissions?page=2');
    const { result } = renderHook(() => useDraftSavedFlag());
    expect(result.current).toBe(false);
    expect(window.location.search).toBe('?page=2');
  });
});
