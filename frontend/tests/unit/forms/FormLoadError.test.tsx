import { describe, it, expect } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import { FormLoadError } from '@/components/forms/FormLoadError';

describe('FormLoadError', () => {
  it('shows "Form not found" with no link', () => {
    render(<FormLoadError kind="not-found" />);

    const alert = screen.getByRole('alert');
    expect(alert).toHaveTextContent('Form not found');
    expect(within(alert).queryByRole('link')).not.toBeInTheDocument();
  });

  it('shows the access-denied message with a link back to /forms', () => {
    render(<FormLoadError kind="forbidden" />);

    const alert = screen.getByRole('alert');
    expect(alert).toHaveTextContent('You do not have access to this form');
    expect(within(alert).getByRole('link', { name: 'Back to your forms' })).toHaveAttribute('href', '/forms');
  });

  it('shows a generic load error with no link', () => {
    render(<FormLoadError kind="failed" />);

    const alert = screen.getByRole('alert');
    expect(alert).toHaveTextContent('Failed to load form');
    expect(within(alert).queryByRole('link')).not.toBeInTheDocument();
  });
});
