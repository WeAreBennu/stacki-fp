import { describe, it, expect } from 'vitest';
import { useState } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { axe } from 'vitest-axe';

import { FieldRenderer } from '@/components/forms/FieldRenderer';
import type { EvaluationContext, FieldType, FormField } from '@/lib/forms/types';

// QP's paper wire list: 0.8 mil needs a pad opening over 45 um (shown greyed
// out below that), 1.0 mil over 50 um (hidden below that).
const wire = (type: FieldType, extra: Partial<FormField> = {}): FormField => ({
  id: 'wire',
  type,
  label: 'Wire size',
  options: [
    { label: '0.7 mil', value: '0_7' },
    {
      label: '0.8 mil', value: '0_8',
      showIf: [{ field: 'die.pad', operator: 'gt', value: 45 }],
      whenUnavailable: 'disable',
      unavailableMessage: 'Needs a pad opening over 45 um.',
    },
    { label: '1.0 mil', value: '1_0', showIf: [{ field: 'die.pad', operator: 'gt', value: 50 }] },
  ],
  ...extra,
});

const padOf = (pad: number): EvaluationContext => ({ formData: { die: { pad } }, currentStep: 0 });

// The pad opening is a button here, so a test can change the other answer.
function Harness({ field, initial, pad }: { field: FormField; initial?: unknown; pad: number }) {
  const [value, setValue] = useState<unknown>(initial);
  const [padValue, setPad] = useState(pad);
  return (
    <>
      <button type="button" onClick={() => setPad(40)}>Small pad</button>
      <FieldRenderer field={field} value={value} onChange={setValue} context={padOf(padValue)} />
      <pre data-testid="value">{JSON.stringify(value ?? null)}</pre>
    </>
  );
}

const stored = () => JSON.parse(screen.getByTestId('value').textContent || 'null');

describe('FieldRenderer conditional options', () => {
  it('greys out an unavailable option with its reason and leaves a hidden one out', async () => {
    const { container } = render(<Harness field={wire('radio')} pad={40} />);
    const greyed = screen.getByRole('radio', { name: '0.8 mil' });
    expect(greyed).toHaveAttribute('aria-disabled', 'true');
    expect(greyed).toHaveAccessibleDescription('Needs a pad opening over 45 um.');
    expect(screen.queryByRole('radio', { name: '1.0 mil' })).not.toBeInTheDocument();
    expect((await axe(container)).violations).toEqual([]);
  });

  it('clears a chosen option that becomes unavailable and says why', async () => {
    const { container } = render(<Harness field={wire('radio')} initial="1_0" pad={60} />);
    expect(screen.getByRole('radio', { name: '1.0 mil' })).toBeChecked();
    await userEvent.click(screen.getByRole('button', { name: 'Small pad' }));
    expect(stored()).toBeNull();
    expect(screen.getByRole('status')).toHaveTextContent(
      'Wire size: "1.0 mil" was cleared. It is not available with your other answers.',
    );
    expect(screen.getByRole('radiogroup').closest('fieldset')).toHaveAccessibleDescription(/was cleared/);
    expect((await axe(container)).violations).toEqual([]);
  });

  it('tells screen readers the choices changed when nothing chosen was cleared', async () => {
    render(<Harness field={wire('radio')} initial="0_7" pad={60} />);
    expect(screen.getByRole('status')).toHaveTextContent('');
    await userEvent.click(screen.getByRole('button', { name: 'Small pad' }));
    expect(stored()).toBe('0_7');
    expect(screen.getByRole('status')).toHaveTextContent('Wire size: the choices changed, 1 of 3 available.');
    expect(screen.getByRole('status')).toHaveClass('sr-only');
  });

  it('drops an unavailable choice from a checkbox list and greys it out', async () => {
    render(<Harness field={wire('checkbox')} initial={['0_7', '0_8']} pad={60} />);
    await userEvent.click(screen.getByRole('button', { name: 'Small pad' }));
    expect(stored()).toEqual(['0_7']);
    expect(screen.getByRole('checkbox', { name: '0.8 mil' })).toHaveAttribute('aria-disabled', 'true');
    await userEvent.click(screen.getByRole('checkbox', { name: '0.7 mil' }));
    expect(stored()).toEqual([]);
  });

  it('lists a greyed-out option in a select that cannot be picked', async () => {
    render(<Harness field={wire('select')} pad={40} />);
    await userEvent.click(screen.getByRole('combobox', { name: 'Wire size' }));
    const greyed = await screen.findByRole('option', { name: /0\.8 mil/ });
    expect(greyed).toHaveAttribute('aria-disabled', 'true');
    expect(greyed).toHaveTextContent('Needs a pad opening over 45 um.');
    await userEvent.click(screen.getByRole('option', { name: '0.7 mil' }));
    expect(stored()).toBe('0_7');
  });

  it('leaves a read-only field alone and renders no notice for plain options', () => {
    const calculated = wire('radio', { calculate: { formula: 'die.missing', dependencies: [] } });
    const { unmount } = render(<Harness field={calculated} initial="1_0" pad={40} />);
    expect(stored()).toBe('1_0');
    unmount();
    render(<Harness field={{ id: 'p', type: 'radio', label: 'Plain', options: [{ label: 'A', value: 'a' }] }} pad={40} />);
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });
});
