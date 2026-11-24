import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { SubmissionHistoryListPage } from '@/components/submissions/SubmissionHistoryListPage';

vi.mock('@/components/submissions/SubmissionHistoryList', () => ({
  SubmissionHistoryList: ({ notice }: { notice?: ReactNode }) => <div>Real submission history{notice}</div>,
}));

afterEach(() => {
  window.history.replaceState(null, '', '/');
});

describe('SubmissionHistoryListPage', () => {
  it('renders SubmissionHistoryList as the island root', () => {
    render(<SubmissionHistoryListPage />);
    expect(screen.getByText('Real submission history')).toBeInTheDocument();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('confirms the saved draft after Save Draft brought the customer here', async () => {
    window.history.replaceState(null, '', '/submissions?saved=draft');
    render(<SubmissionHistoryListPage />);
    expect(await screen.findByRole('status')).toHaveTextContent('Draft saved.');
    expect(screen.getByRole('link', { name: 'Continue your build sheet' })).toHaveAttribute('href', '/forms');
  });
});
