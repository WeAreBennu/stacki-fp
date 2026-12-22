import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { FieldEditorValidation } from '@/components/dev/FieldEditorValidation';
import { FieldRenderer } from '@/components/forms/FieldRenderer';
import type { FormField } from '@/lib/forms/types';

const quantity: FormField = { id: 'q', type: 'number', label: 'Quantity', validation: { min: 1 } };
const whole: FormField = { ...quantity, validation: { min: 1, integer: true } };

describe('Whole numbers only', () => {
  it('is set from the builder and listed in the summary', async () => {
    const onUpdate = vi.fn();
    const { rerender } = render(<FieldEditorValidation field={quantity} onUpdate={onUpdate} />);
    await userEvent.click(screen.getByRole('checkbox', { name: 'Whole numbers only' }));
    expect(onUpdate).toHaveBeenCalledWith(whole);
    rerender(<FieldEditorValidation field={whole} onUpdate={onUpdate} />);
    expect(screen.getByRole('list')).toHaveTextContent('Whole numbers only');
  });

  it('is not offered on a unit field', () => {
    render(<FieldEditorValidation field={{ ...quantity, type: 'unit' }} onUpdate={vi.fn()} />);
    expect(screen.queryByRole('checkbox', { name: 'Whole numbers only' })).toBeNull();
  });

  it.each([[whole, '1'], [quantity, 'any']])('sets the input step', (field, step) => {
    render(<FieldRenderer field={field} value={2} onChange={vi.fn()} context={{ formData: {}, currentStep: 0 }} />);
    expect(screen.getByRole('spinbutton')).toHaveAttribute('step', step);
  });
});
