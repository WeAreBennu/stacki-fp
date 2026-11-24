import { describe, it, expect } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import { ManagedDetails } from '@/components/account/ManagedDetails';

describe('ManagedDetails', () => {
  it('lists email and role as plain text and says who changes them', () => {
    render(<ManagedDetails email="c@example.com" roleLabel="Client" />);
    const list = screen.getByRole('list', { name: 'Managed by QP' });
    expect(within(list).getAllByRole('listitem').map((item) => item.textContent)).toEqual(['Emailc@example.com', 'RoleClient']);
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    expect(screen.getByText(/ask a QP admin/i)).toBeInTheDocument();
  });
});
