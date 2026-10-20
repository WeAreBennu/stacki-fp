import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';

import { GroupRowsTable } from '@/components/admin/GroupRowsTable';

describe('GroupRowsTable', () => {
  it('shows object cells as JSON, null cells as empty and skips null rows', () => {
    render(
      <GroupRowsTable
        label="rows"
        fieldKey="s.rows"
        rows={[null, { lot: 'A', extra: { a: 1 }, note: null }]}
        confidential={new Set()}
      />
    );
    expect(screen.getByRole('cell', { name: /\{"a":1\}/ })).toBeInTheDocument();
    expect(screen.getAllByRole('row')).toHaveLength(2);
  });

  it('shows no rows for a group whose rows are all empty', () => {
    render(<GroupRowsTable label="rows" fieldKey="s.rows" rows={[{ lot: '' }]} confidential={new Set()} />);
    expect(screen.getAllByRole('row')).toHaveLength(1);
  });
});
