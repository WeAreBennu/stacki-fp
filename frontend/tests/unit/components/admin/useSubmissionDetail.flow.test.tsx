import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';

vi.mock('@/lib/db/authFetch', () => ({ authFetch: vi.fn() }));

import { authFetch } from '@/lib/db/authFetch';
import { useSubmissionDetail } from '@/components/admin/useSubmissionDetail';

// A flow submission pinned to module revisions loads its sections from the detail API.
const row = {
  id: 'sub-3', form_schema_id: null, module_revisions: { 'shared-start': 1 }, form_data: {},
} as any;
const sections = [{ path: 'start', title: 'Shared start', fields: [] }];

describe('useSubmissionDetail flow sections', () => {
  beforeEach(() => vi.clearAllMocks());

  it('adds the flow sections from the detail API', async () => {
    vi.mocked(authFetch).mockResolvedValue({
      ok: true,
      json: async () => ({ ...row, toggle_labels: {}, flow_sections: sections }),
    } as any);
    const { result } = renderHook(() => useSubmissionDetail(row));
    await waitFor(() => expect(result.current.detail?.flow_sections).toEqual(sections));
    expect(authFetch).toHaveBeenCalledWith('/api/submissions/sub-3');
  });

  it('adds flow_edit_modules too, for the admin editor (#251)', async () => {
    const editModules = { 'shared-start': { slug: 'shared-start', name: 'Shared start', revision: 1, steps: [] } };
    vi.mocked(authFetch).mockResolvedValue({
      ok: true,
      json: async () => ({ ...row, toggle_labels: {}, flow_sections: sections, flow_edit_modules: editModules }),
    } as any);
    const { result } = renderHook(() => useSubmissionDetail(row));
    await waitFor(() => expect(result.current.detail?.flow_edit_modules).toEqual(editModules));
  });
});
