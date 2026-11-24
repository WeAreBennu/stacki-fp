import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { SubmissionHistoryList } from '@/components/submissions/SubmissionHistoryList';

vi.mock('@/lib/db/authFetch', () => ({
  authFetch: vi.fn().mockResolvedValue({
    ok: true, json: async () => ({ submissions: [], total: 0, page: 1, limit: 50, totalPages: 1 }),
  }),
}));

describe('SubmissionHistoryList notice', () => {
  it('shows a notice under the page heading when given one', async () => {
    render(<SubmissionHistoryList notice={<p>Saved notice</p>} />);
    const heading = screen.getByRole('heading', { level: 1, name: 'Submission history' });
    const notice = screen.getByText('Saved notice');
    expect(heading.compareDocumentPosition(notice) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(await screen.findByText('0 total submissions')).toBeInTheDocument();
  });
});
