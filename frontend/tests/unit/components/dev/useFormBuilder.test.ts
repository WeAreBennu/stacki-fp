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
    (global.fetch as any).mockResolvedValue({ ok: true, json: async () => ({ id: 'new-id', slug: 'my-form' }) });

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
    (global.fetch as any).mockResolvedValue({ ok: true, json: async () => ({ id: 'new-id', slug: 'my-form' }) });

    const { result } = renderHook(() => useFormBuilder());
    act(() => result.current.setName('My Form'));

    await act(async () => {
      await result.current.saveForm();
    });

    expect(window.location.href).toBe('/dev/forms/my-form/edit');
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
  it('strips the builder-only idAuto flag so saved field ids never change', async () => {
    (global.fetch as any).mockResolvedValue({ ok: true, json: async () => ({ id: 'new-id', slug: 'my-form' }) });
    const { result } = renderHook(() => useFormBuilder());
    act(() => result.current.setName('My Form'));
    act(() =>
      result.current.setSteps([
        { id: 's1', title: 'Step 1', fields: [{ id: 'first_name', idAuto: true, type: 'text', label: 'First name' }] },
      ])
    );

    await act(async () => {
      await result.current.saveForm();
    });

    const body = JSON.parse((global.fetch as any).mock.calls[0][1].body);
    expect(body.steps[0].fields[0]).toEqual({ id: 'first_name', type: 'text', label: 'First name' });
    // The builder's own state is locked too, so later label edits keep the id.
    expect(result.current.steps[0].fields[0].idAuto).toBeUndefined();
  });

  it('includes documentNumber and revision in the save payload when set', async () => {
    (global.fetch as any).mockResolvedValue({ ok: true, json: async () => ({ id: 'new-id', slug: 'my-form' }) });

    const { result } = renderHook(() => useFormBuilder());
    act(() => {
      result.current.setName('My Form');
      result.current.setDocumentNumber('FM-1234');
      result.current.setDocumentRevision('A');
    });

    await act(async () => {
      await result.current.saveForm();
    });

    const body = JSON.parse((global.fetch as any).mock.calls[0][1].body);
    expect(body.documentNumber).toBe('FM-1234');
    expect(body.documentRevision).toBe('A');
  });

  it('omits documentNumber and documentRevision from the save payload when blank', async () => {
    (global.fetch as any).mockResolvedValue({ ok: true, json: async () => ({ id: 'new-id', slug: 'my-form' }) });

    const { result } = renderHook(() => useFormBuilder());
    act(() => result.current.setName('My Form'));

    await act(async () => {
      await result.current.saveForm();
    });

    const body = JSON.parse((global.fetch as any).mock.calls[0][1].body);
    expect(body.documentNumber).toBeUndefined();
    expect(body.documentRevision).toBeUndefined();
  });

  it('refuses to save when two fields in the form share an id', async () => {
    const { result } = renderHook(() => useFormBuilder());
    act(() => result.current.setName('My Form'));
    act(() =>
      result.current.setSteps([
        { id: 's1', title: 'A', fields: [{ id: 'email', type: 'text', label: 'Email' }] },
        { id: 's2', title: 'B', fields: [{ id: 'email', type: 'text', label: 'Work email' }] },
      ])
    );

    let saved: boolean | undefined;
    await act(async () => {
      saved = await result.current.saveForm();
    });

    expect(saved).toBe(false);
    expect(result.current.error).toBe('Field ID "email" is used more than once in this form');
    expect(global.fetch).not.toHaveBeenCalled();
  });
});
