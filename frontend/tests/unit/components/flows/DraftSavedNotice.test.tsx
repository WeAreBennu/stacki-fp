import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { DraftSavedNotice } from '@/components/flows/DraftSavedNotice';

describe('DraftSavedNotice', () => {
  it('announces the save politely and takes focus so screen readers read it', () => {
    render(<DraftSavedNotice resumeHref="/forms" />);
    const notice = screen.getByRole('status');
    expect(notice).toHaveTextContent('Draft saved.');
    expect(notice).toHaveFocus();
  });

  it('links back to the build sheet when given where to resume', () => {
    render(<DraftSavedNotice resumeHref="/forms" />);
    expect(screen.getByRole('link', { name: 'Continue your build sheet' })).toHaveAttribute('href', '/forms');
  });

  it('has no link when the build sheet is already on the page', () => {
    render(<DraftSavedNotice />);
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  });
});
