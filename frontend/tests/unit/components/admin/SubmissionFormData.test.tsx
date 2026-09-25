import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

const { downloadSubmissionFile } = vi.hoisted(() => ({ downloadSubmissionFile: vi.fn() }));
vi.mock('@/lib/confidential/downloadSubmissionFile', () => ({ downloadSubmissionFile }));

import { SubmissionFormData } from '@/components/admin/SubmissionFormData';

const file = (n: number) => ({ path: `c/f/drawing/${n}.enc`, name: `drawing-${n}.pdf`, size: 1, encrypted: true });
const submission = {
  id: 's1',
  confidential_fields: ['die.thickness', 'die.drawing'],
  form_data: {
    die: { thickness: 150, notes: 'standard', drawing: [file(0), file(1)], photo: { path: 'p', name: 'x.png', size: 1 } },
    legacy_flat: 'value',
  },
} as any;

describe('SubmissionFormData', () => {
  beforeEach(() => vi.clearAllMocks());

  it('lists each field, badging only the confidential ones', () => {
    render(<SubmissionFormData submission={submission} />);
    expect(screen.getByText('thickness').parentElement).toHaveTextContent('Confidential');
    expect(screen.getByText('notes').parentElement).not.toHaveTextContent('Confidential');
    expect(screen.getByText('150')).toBeInTheDocument();
    expect(screen.getByText('legacy flat')).toBeInTheDocument();
    expect(screen.getByText(/"x.png"/)).toBeInTheDocument();
  });

  it('downloads an encrypted file by field key and index', async () => {
    downloadSubmissionFile.mockResolvedValue(undefined);
    render(<SubmissionFormData submission={submission} />);

    await userEvent.click(screen.getByRole('button', { name: 'Download drawing-1.pdf' }));

    expect(downloadSubmissionFile).toHaveBeenCalledWith('s1', 'die.drawing', 1, 'drawing-1.pdf');
  });

  it('reports a failed download', async () => {
    downloadSubmissionFile.mockRejectedValue(new Error('Failed to download file'));
    render(<SubmissionFormData submission={{ ...submission, form_data: { die: { drawing: file(0) } } }} />);

    await userEvent.click(screen.getByRole('button', { name: 'Download drawing-0.pdf' }));

    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('Failed to download file'));
  });

  it('copes with no form data or confidential list', () => {
    const { container } = render(<SubmissionFormData submission={{ id: 's', form_data: null } as any} />);
    expect(container.textContent).toBe('');
  });
});
