import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useFormBuilder } from '@/components/dev/useFormBuilder';
import type { FormStep } from '@/lib/forms/types';

vi.mock('@/lib/db/supabase', () => ({
  supabase: {
    auth: {
      getSession: vi.fn().mockResolvedValue({
        data: { session: { access_token: 'test-token' } },
      }),
    },
  },
}));

// loadForm() never settles here: each test sets the state it saves directly.
vi.mock('@/lib/db/authFetch', () => ({
  authFetch: vi.fn(() => new Promise(() => {})),
}));

global.fetch = vi.fn();

const oneStep: FormStep[] = [{ id: 'step_1', title: 'Step 1', fields: [] }];

function editing(steps: FormStep[] = oneStep) {
  const hook = renderHook(() => useFormBuilder('form-1'));
  act(() => {
    hook.result.current.setName('My Form');
    hook.result.current.setSteps(steps);
  });
  return hook;
}

async function save(result: { current: ReturnType<typeof useFormBuilder> }) {
  let saved: boolean | undefined;
  await act(async () => {
    saved = await result.current.saveForm();
  });
  return saved;
}

const sentBody = () => JSON.parse((global.fetch as any).mock.calls[0][1].body);

describe('useFormBuilder', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    (global.fetch as any).mockResolvedValue({ ok: true, json: async () => ({ id: 'form-1' }) });
  });

  it('updates the form via PUT', async () => {
    const { result } = editing();
    await save(result);

    const [url, options] = (global.fetch as any).mock.calls[0];
    expect(url).toBe('/api/forms/form-1/update');
    expect(options.method).toBe('PUT');
    expect(sentBody().kind).toBeUndefined();
  });

  it('strips the builder-only idAuto flag so saved field ids never change', async () => {
    const { result } = editing([
      { id: 's1', title: 'Step 1', fields: [{ id: 'first_name', idAuto: true, type: 'text', label: 'First name' }] },
    ]);
    await save(result);

    expect(sentBody().steps[0].fields[0]).toEqual({ id: 'first_name', type: 'text', label: 'First name' });
    // The builder's own state is locked too, so later label edits keep the id.
    expect(result.current.steps[0].fields[0].idAuto).toBeUndefined();
  });

  it('includes documentNumber and revision in the save payload when set', async () => {
    const { result } = editing();
    act(() => {
      result.current.setDocumentNumber('FM-1234');
      result.current.setDocumentRevision('A');
    });
    await save(result);

    expect(sentBody().documentNumber).toBe('FM-1234');
    expect(sentBody().documentRevision).toBe('A');
  });

  it('omits documentNumber and documentRevision from the save payload when blank', async () => {
    const { result } = editing();
    await save(result);

    expect(sentBody().documentNumber).toBeUndefined();
    expect(sentBody().documentRevision).toBeUndefined();
  });

  it('refuses to save when two fields in the form share an id', async () => {
    const { result } = editing([
      { id: 's1', title: 'A', fields: [{ id: 'email', type: 'text', label: 'Email' }] },
      { id: 's2', title: 'B', fields: [{ id: 'email', type: 'text', label: 'Work email' }] },
    ]);

    expect(await save(result)).toBe(false);
    expect(result.current.error).toBe('Field ID "email" is used more than once in this form');
    expect(global.fetch).not.toHaveBeenCalled();
  });
});
