import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { StatusMark } from '@/components/admin/StatusMark';

describe('StatusMark', () => {
  it.each([
    ['submitted', 'Submitted', 'text-info'],
    ['under_review', 'Under review', 'text-warning'],
    ['approved', 'Approved', 'text-success'],
    ['rejected', 'Rejected', 'text-destructive'],
    ['draft', 'Draft', 'text-muted-foreground'],
  ] as const)('shows %s as "%s" in %s', (status, label, colour) => {
    render(<StatusMark status={status} />);
    expect(screen.getByText(label)).toHaveClass(colour);
  });

  it('accepts extra classes', () => {
    render(<StatusMark status="draft" className="ml-2" />);
    expect(screen.getByText('Draft')).toHaveClass('ml-2');
  });
});
