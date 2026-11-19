import { describe, it, expect, vi } from 'vitest';
import { useState } from 'react';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { axe } from 'vitest-axe';
import { OptionConditionsEditor } from '@/components/dev/OptionConditionsEditor';
import type { FormField, FormStep } from '@/lib/forms/types';

const allSteps: FormStep[] = [
  { id: 'die', title: 'Die', fields: [{ id: 'pad', type: 'number', label: 'Pad opening' }] },
  { id: 'bonding', title: 'Bonding', fields: [] },
];

const wire: FormField = {
  id: 'wire', type: 'select', label: 'Wire size',
  options: [{ label: '0.8 mil', value: '0_8' }, { label: '', value: 'x' }],
};

function Harness({ onSaved }: { onSaved: (field: FormField) => void }) {
  const [field, setField] = useState(wire);
  return (
    <OptionConditionsEditor
      field={field}
      allSteps={allSteps}
      currentStepId="bonding"
      onUpdate={(next) => { setField(next); onSaved(next); }}
    />
  );
}

describe('OptionConditionsEditor', () => {
  it('renders nothing for a field without options', () => {
    const { container } = render(
      <OptionConditionsEditor field={{ id: 'f', type: 'select', label: 'F' }} allSteps={allSteps} currentStepId="bonding" onUpdate={vi.fn()} />,
    );
    expect(container).toBeEmptyDOMElement();
  });

  it('adds a condition, greys the option out with a reason, then removes it again', async () => {
    const user = userEvent.setup();
    const onSaved = vi.fn();
    const { container } = render(<Harness onSaved={onSaved} />);
    expect(screen.getByText('Option 2: always offered')).toBeInTheDocument();

    const first = screen.getByText('0.8 mil: always offered').closest('details') as HTMLElement;
    await user.click(screen.getByText('0.8 mil: always offered'));
    await user.click(within(first).getByRole('button', { name: 'Add rule' }));
    expect(onSaved).toHaveBeenLastCalledWith(expect.objectContaining({
      options: [
        { label: '0.8 mil', value: '0_8', showIf: { logic: 'AND', rules: [{ field: 'die.pad', operator: 'eq', value: '' }] } },
        { label: '', value: 'x' },
      ],
    }));
    expect(screen.getByText('Offer "0.8 mil" if')).toBeInTheDocument();

    await user.click(within(first).getByRole('combobox', { name: 'When not offered' }));
    await user.click(await screen.findByRole('option', { name: 'Show it greyed out' }));
    await user.type(within(first).getByLabelText('Reason shown to the client'), 'Pad');
    const option = onSaved.mock.lastCall![0].options[0];
    expect(option).toMatchObject({ whenUnavailable: 'disable', unavailableMessage: 'Pad' });
    expect((await axe(container)).violations).toEqual([]);

    await user.click(within(first).getByRole('button', { name: 'Delete condition 1' }));
    expect(onSaved.mock.lastCall![0].options[0]).toEqual({ label: '0.8 mil', value: '0_8' });
  });

  it('keeps hide as the default and drops an empty reason', async () => {
    const user = userEvent.setup();
    const onSaved = vi.fn();
    render(<Harness onSaved={onSaved} />);
    const first = screen.getByText('0.8 mil: always offered').closest('details') as HTMLElement;
    await user.click(screen.getByText('0.8 mil: always offered'));
    await user.click(within(first).getByRole('button', { name: 'Add rule' }));
    await user.type(within(first).getByLabelText('Reason shown to the client'), 'R');
    await user.clear(within(first).getByLabelText('Reason shown to the client'));
    const option = onSaved.mock.lastCall![0].options[0];
    expect(option.whenUnavailable).toBeUndefined();
    expect(option.unavailableMessage).toBeUndefined();
  });
});
