import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useFormBuilder } from '@/components/dev/useFormBuilder';

vi.mock('@/lib/db/supabase', () => ({
  supabase: {
    auth: {
      getSession: vi.fn().mockResolvedValue({
        data: { session: { access_token: 'test-token' } },
      }),
    },
  },
}));

vi.mock('@/lib/db/authFetch', () => ({
  authFetch: vi.fn(),
}));

global.fetch = vi.fn();
window.location = { href: '' } as any;

describe('useFormBuilder', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.location.href = '';
  });

  it('creates a new form via POST when there is no formId', async () => {
    (global.fetch as any).mockResolvedValue({ ok: true, json: async () => ({ id: 'new-id' }) });

    const { result } = renderHook(() => useFormBuilder());
    act(() => result.current.setName('My Form'));

    await act(async () => {
      await result.current.saveForm();
    });

    const [url, options] = (global.fetch as any).mock.calls[0];
    expect(url).toBe('/api/forms/create');
    expect(options.method).toBe('POST');
  });

  it('navigates to the edit page for the newly created form, so a second save updates it', async () => {
    (global.fetch as any).mockResolvedValue({ ok: true, json: async () => ({ id: 'new-id' }) });

    const { result } = renderHook(() => useFormBuilder());
    act(() => result.current.setName('My Form'));

    await act(async () => {
      await result.current.saveForm();
    });

    expect(window.location.href).toBe('/dev/forms/new-id/edit');
  });

  it('updates the existing form via PUT when a formId is already present', async () => {
    (global.fetch as any).mockResolvedValue({ ok: true, json: async () => ({ id: 'form-1' }) });

    const { result } = renderHook(() => useFormBuilder('form-1'));
    act(() => {
      result.current.setName('My Form');
      // loadForm()'s own fetch is mocked separately (authFetch) and not
      // configured here - set steps directly so the "at least one step"
      // guard in saveForm() doesn't block this test on unrelated behavior.
      result.current.setSteps([{ id: 'step_1', title: 'Step 1', fields: [] }]);
    });

    await act(async () => {
      await result.current.saveForm();
    });

    const [url, options] = (global.fetch as any).mock.calls[0];
    expect(url).toBe('/api/forms/form-1/update');
    expect(options.method).toBe('PUT');
    // Already editing this form - no navigation needed.
    expect(window.location.href).toBe('');
  });
});
