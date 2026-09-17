import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { PasswordStrengthMeter } from '@/components/admin/PasswordStrengthMeter';

describe('PasswordStrengthMeter', () => {
  it('renders nothing when the password is empty', () => {
    const { container } = render(<PasswordStrengthMeter password="" />);
    expect(container).toBeEmptyDOMElement();
  });

  it('labels a short password as Weak', () => {
    render(<PasswordStrengthMeter password="abc" />);
    expect(screen.getByText('Weak')).toBeInTheDocument();
  });

  it('labels a moderately strong password as Medium', () => {
    render(<PasswordStrengthMeter password="abcdefgh1234" />);
    expect(screen.getByText('Medium')).toBeInTheDocument();
  });

  it('labels a fully strong password as Strong', () => {
    render(<PasswordStrengthMeter password="Abcdefgh1234!@#$" />);
    expect(screen.getByText('Strong')).toBeInTheDocument();
  });

  it('shows feedback items for missing requirements', () => {
    render(<PasswordStrengthMeter password="abc" />);
    expect(screen.getByText(/Use at least 12 characters/)).toBeInTheDocument();
  });

  it('shows no feedback list once every requirement is met', () => {
    render(<PasswordStrengthMeter password="Abcdefgh1234!@#$" />);
    expect(screen.queryByText(/Add/)).not.toBeInTheDocument();
  });
});
