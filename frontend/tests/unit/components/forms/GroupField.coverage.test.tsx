import { describe, it, expect, vi } from 'vitest';
import { useState } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { GroupField } from '@/components/forms/GroupField';
import type { FormField } from '@/lib/forms/types';

const context = { formData: {}, currentStep: 0 };

describe('GroupField edges', () => {
  it('renders a group without children or toggles, with its help text', () => {
    const field = { id: 'g', type: 'group', label: 'Empty group', helpText: 'Nothing to fill' } as FormField;
    render(<GroupField field={field} value={undefined} onChange={vi.fn()} context={context} />);
    expect(screen.getByText('Nothing to fill')).toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'Empty group 1 of 1' })).toBeInTheDocument();
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument();
  });

  it('gives a new row the shared value while same for all is checked', async () => {
    const field = {
      id: 'rows',
      type: 'group',
      label: 'Rows',
      maxRows: 3,
      rowToggles: [{ id: 'same', label: 'Same lot for all', childId: 'lot', mode: 'shared' }],
      children: [
        { id: 'lot', type: 'text', label: 'Lot' },
        { id: 'size', type: 'text', label: 'Size' },
      ],
    } as unknown as FormField;
    function Harness() {
      const [value, setValue] = useState<unknown>([{ lot: 'A' }]);
      return (
        <>
          <GroupField field={field} value={value} onChange={setValue} toggleState={{ same: true }} context={context} />
          <pre data-testid="value">{JSON.stringify(value)}</pre>
        </>
      );
    }
    render(<Harness />);
    await userEvent.click(screen.getByRole('button', { name: 'Add another' }));
    expect(JSON.parse(screen.getByTestId('value').textContent || '[]')).toEqual([{ lot: 'A' }, { lot: 'A' }]);
  });
});
