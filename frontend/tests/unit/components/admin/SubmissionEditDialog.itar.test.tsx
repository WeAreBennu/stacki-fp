import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { renderHook, waitFor } from '@testing-library/react';

vi.mock('@/lib/db/authFetch', () => ({ authFetch: vi.fn() }));
vi.mock('@/components/admin/SubmissionVersionHistory', () => ({ SubmissionVersionHistory: () => null }));

import { authFetch } from '@/lib/db/authFetch';
import { SubmissionEditDialog } from '@/components/admin/SubmissionEditDialog';
import { useSubmissionDetail } from '@/components/admin/useSubmissionDetail';

const listRow = {
  id: 'sub-1', user_id: 'c1', form_id: null, form_schema_id: 'f1', status: 'submitted', review_notes: null,
  reviewed_by: null, version: 1, created_at: 't', updated_at: 't', user_email: 'c@x.y', user_role: 'client',
  itar_controlled: true, form_data: { die: { thickness: '[Confidential]' } },
} as any;
const detail = { ...listRow, form_data: { die: { thickness: 150 } }, confidential_fields: ['die.thickness'], itar_marking: 'Export restricted' };

describe('SubmissionEditDialog for an ITAR controlled submission', () => {
  beforeEach(() => vi.clearAllMocks());

  it('loads the decrypted record and shows it with the marking', async () => {
    vi.mocked(authFetch).mockResolvedValue({ ok: true, json: async () => detail } as any);

    render(<SubmissionEditDialog submission={listRow} onClose={vi.fn()} onUpdated={vi.fn()} />);

    expect(screen.getByText('Loading form data...')).toBeInTheDocument();
    expect(await screen.findByRole('note', { name: 'Export control notice' })).toHaveTextContent('Export restricted');
    expect(screen.getByText('150')).toBeInTheDocument();
    expect(screen.queryByText('[Confidential]')).not.toBeInTheDocument();
    expect(authFetch).toHaveBeenCalledWith('/api/submissions/sub-1');
  });

  it('says so when the record cannot be loaded', async () => {
    vi.mocked(authFetch).mockResolvedValue({ ok: false } as any);
    render(<SubmissionEditDialog submission={listRow} onClose={vi.fn()} onUpdated={vi.fn()} />);
    expect(await screen.findByText('Failed to load submission')).toBeInTheDocument();
  });
});

describe('useSubmissionDetail', () => {
  beforeEach(() => vi.clearAllMocks());

  it('uses an uncontrolled row as-is without fetching', () => {
    const row = { ...listRow, itar_controlled: false };
    const { result } = renderHook(() => useSubmissionDetail(row));
    expect(result.current.detail).toBe(row);
    expect(authFetch).not.toHaveBeenCalled();
  });

  it('ignores a reply that arrives after it is gone', async () => {
    let resolve: (v: unknown) => void = () => {};
    vi.mocked(authFetch).mockReturnValue(new Promise((r) => (resolve = r)) as any);
    const { result, unmount } = renderHook(() => useSubmissionDetail(listRow));
    unmount();
    resolve({ ok: true, json: async () => detail });
    await waitFor(() => expect(result.current.detail).toBeNull());
  });

  it('ignores a failure that arrives after it is gone', async () => {
    let reject: (e: Error) => void = () => {};
    vi.mocked(authFetch).mockReturnValue(new Promise((_, r) => (reject = r)) as any);
    const { result, unmount } = renderHook(() => useSubmissionDetail(listRow));
    unmount();
    reject(new Error('late'));
    await waitFor(() => expect(result.current.error).toBeNull());
  });
});
