import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { ItarBanner, ConfidentialBadge } from '@/components/confidential/ItarBanner';

describe('ItarBanner', () => {
  it('shows the marking as an export control notice', () => {
    render(<ItarBanner marking={'Line one\nLine two'} />);
    const note = screen.getByRole('note', { name: 'Export control notice' });
    expect(note).toHaveTextContent('ITAR controlled');
    expect(note).toHaveTextContent('Line one');
  });
});

describe('ConfidentialBadge', () => {
  it('labels a field as confidential in text', () => {
    render(<ConfidentialBadge />);
    expect(screen.getByText('Confidential')).toBeInTheDocument();
  });
});
