// Save flow for the submission edit dialog (#10), tested at the hook level.

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';

vi.mock('@/components/admin/requestSubmissionUpdate', () => ({
  requestSubmissionUpdate: vi.fn(),
}));

import { requestSubmissionUpdate } from '@/components/admin/requestSubmissionUpdate';
import { useSubmissionEdit } from '@/components/admin/useSubmissionEdit';
import type { SubmissionWithUser } from '@/lib/submissions/types';

const submission = {
  id: 'sub-1',
  status: 'submitted',
  review_notes: null,
  version: 3,
} as SubmissionWithUser;

const latest = { ...submission, status: 'rejected', review_notes: 'Missing drawings', version: 5 } as SubmissionWithUser;

describe('useSubmissionEdit', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('refuses to save without an edit reason', async () => {
    const { result } = renderHook(() => useSubmissionEdit(submission, vi.fn()));

    await act(async () => {
      await result.current.handleSave();
    });

    expect(result.current.reasonError).toBe('Edit reason is required');
    expect(result.current.error).toBeNull();
    expect(requestSubmissionUpdate).not.toHaveBeenCalled();
  });

  it('moves a submission to under review without an edit reason (QA-MAP:reason-not-required)', async () => {
    vi.mocked(requestSubmissionUpdate).mockResolvedValue({ kind: 'saved', submission: latest });
    const onUpdated = vi.fn();
    const { result } = renderHook(() => useSubmissionEdit(submission, onUpdated));

    act(() => result.current.setStatus('under_review'));
    await act(async () => {
      await result.current.handleSave();
    });

    expect(requestSubmissionUpdate).toHaveBeenCalledWith('sub-1', { status: 'under_review', expected_version: 3 });
    expect(onUpdated).toHaveBeenCalledWith(latest);
    expect(result.current.error).toBeNull();
  });

  it('sends only the fields that changed when saving', async () => {
    vi.mocked(requestSubmissionUpdate).mockResolvedValue({ kind: 'saved', submission: latest });
    const onUpdated = vi.fn();
    const { result } = renderHook(() => useSubmissionEdit(submission, onUpdated));

    act(() => result.current.setEditReason('Why'));
    await act(async () => {
      await result.current.handleSave();
    });

    expect(requestSubmissionUpdate).toHaveBeenCalledWith('sub-1', { edit_reason: 'Why', expected_version: 3 });
    expect(onUpdated).toHaveBeenCalledWith(latest);
    expect(result.current.saving).toBe(false);
  });

  it('keeps a conflict and records the error when the save fails', async () => {
    vi.mocked(requestSubmissionUpdate).mockResolvedValue({ kind: 'conflict', current: latest, message: 'Changed' });
    const { result } = renderHook(() => useSubmissionEdit(submission, vi.fn()));

    act(() => result.current.setEditReason('Why'));
    await act(async () => {
      await result.current.handleSave();
    });

    expect(result.current.conflict).toEqual(latest);
    expect(result.current.error).toBe('Changed');
  });

  it('reports the latest row to onConflict so a caller can refresh its own copy', async () => {
    vi.mocked(requestSubmissionUpdate).mockResolvedValue({ kind: 'conflict', current: latest, message: 'Changed' });
    const onConflict = vi.fn();
    const { result } = renderHook(() => useSubmissionEdit(submission, vi.fn(), onConflict));

    act(() => result.current.setEditReason('Why'));
    await act(async () => {
      await result.current.handleSave();
    });

    expect(onConflict).toHaveBeenCalledWith(latest);
  });

  it('does not require onConflict to be passed', async () => {
    vi.mocked(requestSubmissionUpdate).mockResolvedValue({ kind: 'conflict', current: latest, message: 'Changed' });
    const { result } = renderHook(() => useSubmissionEdit(submission, vi.fn()));

    act(() => result.current.setEditReason('Why'));
    await expect(act(async () => {
      await result.current.handleSave();
    })).resolves.not.toThrow();
  });

  it('records a plain error without raising a conflict', async () => {
    vi.mocked(requestSubmissionUpdate).mockResolvedValue({
      kind: 'error',
      message: 'Server down',
      fieldErrors: { 'die.note': 'Note is required' },
    });
    const { result } = renderHook(() => useSubmissionEdit(submission, vi.fn()));

    act(() => result.current.setEditReason('Why'));
    await act(async () => {
      await result.current.handleSave();
    });

    expect(result.current.conflict).toBeNull();
    expect(result.current.error).toBe('Server down');
    expect(result.current.fieldErrors).toEqual({ 'die.note': 'Note is required' });
  });

  it('does nothing on overwrite or reload when there is no conflict', async () => {
    const { result } = renderHook(() => useSubmissionEdit(submission, vi.fn()));

    await act(async () => {
      await result.current.handleOverwrite();
    });
    act(() => result.current.handleReload());

    expect(requestSubmissionUpdate).not.toHaveBeenCalled();
    expect(result.current.status).toBe('submitted');
  });

  it('reload moves the base version forward and uses it for the next save', async () => {
    vi.mocked(requestSubmissionUpdate)
      .mockResolvedValueOnce({ kind: 'conflict', current: latest, message: 'Changed' })
      .mockResolvedValueOnce({ kind: 'saved', submission: { ...latest, version: 6 } });
    const { result } = renderHook(() => useSubmissionEdit(submission, vi.fn()));

    act(() => result.current.setEditReason('Why'));
    await act(async () => {
      await result.current.handleSave();
    });
    act(() => result.current.handleReload());

    expect(result.current.base).toEqual(latest);
    expect(result.current.status).toBe('rejected');
    expect(result.current.reviewNotes).toBe('Missing drawings');

    await act(async () => {
      await result.current.handleSave();
    });
    expect(requestSubmissionUpdate).toHaveBeenLastCalledWith('sub-1', { edit_reason: 'Why', expected_version: 5 });
  });

  it('keep editing clears the conflict and error', async () => {
    vi.mocked(requestSubmissionUpdate).mockResolvedValue({ kind: 'conflict', current: latest, message: 'Changed' });
    const { result } = renderHook(() => useSubmissionEdit(submission, vi.fn()));

    act(() => result.current.setEditReason('Why'));
    await act(async () => {
      await result.current.handleSave();
    });
    act(() => result.current.handleKeepEditing());

    expect(result.current.conflict).toBeNull();
    expect(result.current.error).toBeNull();
  });

  it('overwrite sends every on-screen field against the conflicting version', async () => {
    vi.mocked(requestSubmissionUpdate)
      .mockResolvedValueOnce({ kind: 'conflict', current: latest, message: 'Changed' })
      .mockResolvedValueOnce({ kind: 'saved', submission: latest });
    const { result } = renderHook(() => useSubmissionEdit(submission, vi.fn()));

    act(() => result.current.setEditReason('Why'));
    await act(async () => {
      await result.current.handleSave();
    });
    await act(async () => {
      await result.current.handleOverwrite();
    });

    expect(requestSubmissionUpdate).toHaveBeenLastCalledWith('sub-1', {
      status: 'submitted',
      review_notes: '',
      edit_reason: 'Why',
      expected_version: 5,
    });
  });

  it('overwrite also includes form data when it changed', async () => {
    const withFormData = { ...submission, form_data: { die: { note: 'Old' } } } as SubmissionWithUser;
    vi.mocked(requestSubmissionUpdate)
      .mockResolvedValueOnce({ kind: 'conflict', current: latest, message: 'Changed' })
      .mockResolvedValueOnce({ kind: 'saved', submission: latest });
    const { result } = renderHook(() => useSubmissionEdit(withFormData, vi.fn()));

    act(() => result.current.setEditReason('Why'));
    act(() => result.current.updateFormField('die.note', 'New'));
    await act(async () => {
      await result.current.handleSave();
    });
    await act(async () => {
      await result.current.handleOverwrite();
    });

    expect(requestSubmissionUpdate).toHaveBeenLastCalledWith('sub-1', {
      status: 'submitted',
      review_notes: '',
      form_data: { die: { note: 'New' } },
      edit_reason: 'Why',
      expected_version: 5,
    });
  });
});

describe('useSubmissionEdit with no review notes', () => {
  it('treats missing review notes as empty on load and after reload', async () => {
    const { result } = renderHook(() => useSubmissionEdit({ ...submission, review_notes: 'Kept' } as any, vi.fn()));
    expect(result.current.reviewNotes).toBe('Kept');

    vi.mocked(requestSubmissionUpdate).mockResolvedValueOnce({
      kind: 'conflict',
      current: { ...submission, review_notes: null, version: 9 } as any,
      message: 'Changed',
    });
    act(() => result.current.setEditReason('Why'));
    await act(async () => {
      await result.current.handleSave();
    });
    act(() => result.current.handleReload());

    expect(result.current.reviewNotes).toBe('');
    expect(result.current.base.version).toBe(9);
  });
});

describe('useSubmissionEdit form data (#251)', () => {
  const withFormData = { ...submission, form_data: { die: { note: 'Original' } } } as SubmissionWithUser;

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('sends form_data only when a field was edited', async () => {
    vi.mocked(requestSubmissionUpdate).mockResolvedValue({ kind: 'saved', submission: latest });
    const { result } = renderHook(() => useSubmissionEdit(withFormData, vi.fn()));

    act(() => result.current.setEditReason('Why'));
    await act(async () => {
      await result.current.handleSave();
    });

    expect(requestSubmissionUpdate).toHaveBeenCalledWith('sub-1', { edit_reason: 'Why', expected_version: 3 });
  });

  it('updates a field by its "step.field" key and includes it in the save payload', async () => {
    vi.mocked(requestSubmissionUpdate).mockResolvedValue({ kind: 'saved', submission: latest });
    const { result } = renderHook(() => useSubmissionEdit(withFormData, vi.fn()));

    act(() => result.current.updateFormField('die.note', 'Fixed'));
    expect(result.current.formData).toEqual({ die: { note: 'Fixed' } });

    act(() => result.current.setEditReason('Why'));
    await act(async () => {
      await result.current.handleSave();
    });

    expect(requestSubmissionUpdate).toHaveBeenCalledWith('sub-1', {
      form_data: { die: { note: 'Fixed' } },
      edit_reason: 'Why',
      expected_version: 3,
    });
  });

  it('requires a reason even for an otherwise reason-free status move when form data changed', async () => {
    const { result } = renderHook(() => useSubmissionEdit(withFormData, vi.fn()));

    act(() => result.current.updateFormField('die.note', 'Fixed'));
    act(() => result.current.setStatus('under_review'));
    await act(async () => {
      await result.current.handleSave();
    });

    expect(result.current.reasonError).toBe('Edit reason is required');
    expect(requestSubmissionUpdate).not.toHaveBeenCalled();
  });

  it('reload resets form data to the conflicting version', async () => {
    const conflictData = { ...withFormData, form_data: { die: { note: 'From server' } }, version: 9 };
    vi.mocked(requestSubmissionUpdate).mockResolvedValueOnce({
      kind: 'conflict',
      current: conflictData as any,
      message: 'Changed',
    });
    const { result } = renderHook(() => useSubmissionEdit(withFormData, vi.fn()));

    act(() => result.current.updateFormField('die.note', 'Fixed'));
    act(() => result.current.setEditReason('Why'));
    await act(async () => {
      await result.current.handleSave();
    });
    act(() => result.current.handleReload());

    expect(result.current.formData).toEqual({ die: { note: 'From server' } });
  });
});

describe('useSubmissionEdit changed review notes', () => {
  it('sends review notes only when they were edited', async () => {
    vi.mocked(requestSubmissionUpdate).mockResolvedValueOnce({ kind: 'saved', submission: latest });
    const { result } = renderHook(() => useSubmissionEdit(submission, vi.fn()));

    act(() => result.current.setEditReason('Why'));
    act(() => result.current.setReviewNotes('Looks fine'));
    await act(async () => {
      await result.current.handleSave();
    });

    expect(requestSubmissionUpdate).toHaveBeenCalledWith('sub-1', {
      review_notes: 'Looks fine',
      edit_reason: 'Why',
      expected_version: 3,
    });
  });
});
