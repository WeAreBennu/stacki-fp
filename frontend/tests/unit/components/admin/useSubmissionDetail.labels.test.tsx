import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';

vi.mock('@/lib/db/authFetch', () => ({ authFetch: vi.fn() }));

import { authFetch } from '@/lib/db/authFetch';
import { useSubmissionDetail } from '@/components/admin/useSubmissionDetail';

// The list row has no toggle labels; an uncontrolled row with group toggles
// loads them from the detail API, showing the row in the meantime.
const row = {
  id: 'sub-2', form_schema_id: 'f1', itar_controlled: false,
  form_data: { die: { rows: [{ lot: 'A' }], rows__toggles: { same: true } }, other: null },
} as any;
const labels = { 'die.rows': { same: 'Same lot for all' } };

describe('useSubmissionDetail toggle labels', () => {
  beforeEach(() => vi.clearAllMocks());

  it('shows the row at once, then adds the labels from the detail API', async () => {
    vi.mocked(authFetch).mockResolvedValue({ ok: true, json: async () => ({ ...row, toggle_labels: labels }) } as any);
    const { result } = renderHook(() => useSubmissionDetail(row));
    expect(result.current.detail).toBe(row);
    await waitFor(() => expect(result.current.detail?.toggle_labels).toEqual(labels));
    expect(authFetch).toHaveBeenCalledWith('/api/submissions/sub-2');
    expect(result.current.detail?.form_data).toBe(row.form_data);
  });

  it('keeps showing the row with toggle ids when the labels cannot be loaded', async () => {
    vi.mocked(authFetch).mockResolvedValue({ ok: false } as any);
    const { result } = renderHook(() => useSubmissionDetail(row));
    await waitFor(() => expect(authFetch).toHaveBeenCalled());
    expect(result.current.detail).toBe(row);
    expect(result.current.error).toBeNull();
  });

  it('ignores labels that arrive after it is gone', async () => {
    let resolve: (v: unknown) => void = () => {};
    vi.mocked(authFetch).mockReturnValue(new Promise((r) => (resolve = r)) as any);
    const { result, unmount } = renderHook(() => useSubmissionDetail(row));
    unmount();
    resolve({ ok: true, json: async () => ({ toggle_labels: labels }) });
    await waitFor(() => expect(result.current.detail).toBe(row));
  });

  it('does not fetch for a row without group toggles or form data', () => {
    renderHook(() => useSubmissionDetail({ ...row, form_data: { die: { rows: [] } } }));
    renderHook(() => useSubmissionDetail({ ...row, form_data: null }));
    expect(authFetch).not.toHaveBeenCalled();
  });
});
