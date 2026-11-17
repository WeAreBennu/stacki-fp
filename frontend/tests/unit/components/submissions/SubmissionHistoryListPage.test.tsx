import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { SubmissionHistoryListPage } from '@/components/submissions/SubmissionHistoryListPage';

vi.mock('@/components/submissions/SubmissionHistoryList', () => ({
  SubmissionHistoryList: () => <div>Real submission history</div>,
}));

describe('SubmissionHistoryListPage', () => {
  it('renders SubmissionHistoryList as the island root', () => {
    render(<SubmissionHistoryListPage />);
    expect(screen.getByText('Real submission history')).toBeInTheDocument();
  });
});
