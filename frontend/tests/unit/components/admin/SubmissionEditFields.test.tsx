// Each field of the submission edit form reports its change (#10).

import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SubmissionEditFields } from '@/components/admin/SubmissionEditFields';

describe('SubmissionEditFields', () => {
  it('reports status, review notes and reason changes', async () => {
    const user = userEvent.setup();
    const onStatusChange = vi.fn();
    const onReviewNotesChange = vi.fn();
    const onEditReasonChange = vi.fn();
    render(
      <SubmissionEditFields
        status="submitted"
        onStatusChange={onStatusChange}
        reviewNotes=""
        onReviewNotesChange={onReviewNotesChange}
        editReason=""
        onEditReasonChange={onEditReasonChange}
      />
    );

    await user.selectOptions(screen.getByLabelText(/status/i), 'approved');
    await user.type(screen.getByLabelText(/review notes/i), 'A');
    await user.type(screen.getByLabelText(/reason for this edit/i), 'B');

    expect(onStatusChange).toHaveBeenCalledWith('approved');
    expect(onReviewNotesChange).toHaveBeenCalledWith('A');
    expect(onEditReasonChange).toHaveBeenCalledWith('B');
  });
});
