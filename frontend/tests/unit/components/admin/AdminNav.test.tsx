// Unit tests for AdminNav component
// Shared nav tabs used by every admin page; must wrap instead of
// overflowing at narrow viewports (issue #101).

import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { AdminNav } from '@/components/admin/AdminNav';

describe('AdminNav', () => {
  it('renders a link to each admin page', () => {
    render(<AdminNav current="submissions" />);

    expect(screen.getByRole('link', { name: 'Dashboard' })).toHaveAttribute('href', '/admin');
    expect(screen.getByRole('link', { name: 'Users' })).toHaveAttribute('href', '/admin/users');
    expect(screen.getByRole('link', { name: 'Submissions' })).toHaveAttribute('href', '/admin/submissions');
    expect(screen.getByRole('link', { name: 'Audit Log' })).toHaveAttribute('href', '/admin/audit');
  });

  it('marks the current page link, and only that one', () => {
    render(<AdminNav current="audit" />);

    const auditLink = screen.getByRole('link', { name: 'Audit Log' });
    expect(auditLink).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: 'Dashboard' })).not.toHaveAttribute('aria-current');
  });

  it('wraps onto multiple lines instead of overflowing', () => {
    render(<AdminNav current="submissions" />);

    expect(screen.getByRole('navigation')).toHaveClass('flex-wrap');
  });
});
