// Loading the schema behind an editable submission's form data (#251).

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';

vi.mock('@/lib/db/authFetch', () => ({
  authFetch: vi.fn(),
}));

import { authFetch } from '@/lib/db/authFetch';
import { useSubmissionFormSchema } from '@/components/admin/useSubmissionFormSchema';

describe('useSubmissionFormSchema', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('loads nothing without a form schema id', () => {
    const { result } = renderHook(() => useSubmissionFormSchema(null));
    expect(result.current.schema).toBeNull();
    expect(authFetch).not.toHaveBeenCalled();
  });

  it('returns the schema on a successful load', async () => {
    const schema = { id: 'form-1', steps: [] };
    vi.mocked(authFetch).mockResolvedValue({ ok: true, json: async () => schema } as any);

    const { result } = renderHook(() => useSubmissionFormSchema('form-1'));

    await waitFor(() => expect(result.current.schema).toEqual(schema));
  });

  it('stays null when the response is not ok', async () => {
    vi.mocked(authFetch).mockResolvedValue({ ok: false } as any);

    const { result } = renderHook(() => useSubmissionFormSchema('form-1'));

    await waitFor(() => expect(authFetch).toHaveBeenCalled());
    expect(result.current.schema).toBeNull();
  });

  it('stays null when the body is not actually a schema', async () => {
    vi.mocked(authFetch).mockResolvedValue({ ok: true, json: async () => ({ id: 'not-a-schema' }) } as any);

    const { result } = renderHook(() => useSubmissionFormSchema('form-1'));

    await waitFor(() => expect(authFetch).toHaveBeenCalled());
    expect(result.current.schema).toBeNull();
  });

  it('stays null when the fetch rejects', async () => {
    vi.mocked(authFetch).mockRejectedValue(new Error('Network down'));

    const { result } = renderHook(() => useSubmissionFormSchema('form-1'));

    await waitFor(() => expect(authFetch).toHaveBeenCalled());
    expect(result.current.schema).toBeNull();
  });
});
