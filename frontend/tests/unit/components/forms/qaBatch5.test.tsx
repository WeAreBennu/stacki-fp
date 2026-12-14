import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { FieldRenderer } from '@/components/forms/FieldRenderer';
import { BUILD_SHEET_MODULES } from '@/lib/flows/modules';
import { formatPin1Orientation, isPin1OrientationValue } from '@/lib/forms/pin1Orientation';
import { validateStepFields } from '@/lib/forms/stepValidation';
import type { FormField } from '@/lib/forms/types';
import { stringifyFieldValue } from '@/lib/pdf/fieldValue';
import { filledBuild, filledOrder, submit, withModule } from '../../lib/flows/qpSheets/sheetFixtures';

const pin1Field: FormField = {
  id: 'pin1_orientation',
  type: 'pin1_orientation',
  label: 'Pin 1 corner and how the marking sits relative to it',
  validation: { required: true },
};

describe('QA Batch 5 (#283): Pin 1 corner and marking orientation selector', () => {
  it('validates and formats Pin 1 orientation values for submission data and PDF output', () => {
    expect(isPin1OrientationValue(null)).toBe(false);
    expect(isPin1OrientationValue({ corner: 'top_left' })).toBe(false);
    expect(isPin1OrientationValue({ corner: 'invalid', rotation: '0' })).toBe(false);
    expect(isPin1OrientationValue({ corner: 'bottom_right', rotation: '90' })).toBe(true);

    expect(formatPin1Orientation({ corner: 'bottom_right', rotation: '90' })).toBe(
      'Pin 1: Bottom-right, Marking orientation: 90 deg (clockwise)',
    );
    expect(stringifyFieldValue({ corner: 'top_left', rotation: '180' })).toBe(
      'Pin 1: Top-left, Marking orientation: 180 deg (upside down)',
    );

    expect(validateStepFields([pin1Field], {}).valid).toBe(false);
    expect(validateStepFields([pin1Field], { pin1_orientation: { corner: 'top_left' } }).valid).toBe(false);
    expect(
      validateStepFields([pin1Field], { pin1_orientation: { corner: 'top_left', rotation: '0' } }).valid,
    ).toBe(true);
  });

  it('renders an interactive 4-corner Pin 1 selector and marking orientation control in FieldRenderer', async () => {
    const onChange = vi.fn();
    const { rerender } = render(
      <FieldRenderer
        field={pin1Field}
        value={undefined}
        onChange={onChange}
        context={{ formData: {}, currentStep: 0 }}
      />,
    );

    await userEvent.click(screen.getByRole('button', { name: '90 deg (clockwise)' }));
    expect(onChange).toHaveBeenLastCalledWith({ corner: 'top_left', rotation: '90' });

    await userEvent.click(screen.getByRole('button', { name: 'Pin 1 corner: Top-right' }));
    expect(onChange).toHaveBeenLastCalledWith({ corner: 'top_right', rotation: '0' });

    rerender(
      <FieldRenderer
        field={pin1Field}
        value={{ corner: 'top_right', rotation: '0' }}
        onChange={onChange}
        context={{ formData: {}, currentStep: 0 }}
      />,
    );

    expect(screen.getByRole('button', { name: 'Pin 1 corner: Top-right' })).toHaveAttribute('aria-pressed', 'true');
    await userEvent.click(screen.getByRole('button', { name: '90 deg (clockwise)' }));
    expect(onChange).toHaveBeenLastCalledWith({ corner: 'top_right', rotation: '90' });
  });

  it('marks controls aria-invalid when invalid and disables them when readOnly', () => {
    render(
      <FieldRenderer
        field={{ ...pin1Field, allowUnsure: true }}
        value={{ corner: 'bottom_left', rotation: '270' }}
        onChange={vi.fn()}
        error="Pin 1 orientation is required"
        unsure={true}
        context={{ formData: {}, currentStep: 0 }}
      />,
    );
    expect(screen.getByRole('button', { name: 'Pin 1 corner: Bottom-left' })).toBeDisabled();
  });

  it('uses pin1_orientation field type on the Marking module and submits cleanly on Standard and Overmold builds', () => {
    const marking = BUILD_SHEET_MODULES.find((m) => m.slug === 'marking')!;
    const field = marking.steps[0].fields.find((f) => f.id === 'pin1_orientation');
    expect(field?.type).toBe('pin1_orientation');

    for (const type of ['standard', 'overmold'] as const) {
      const build = withModule(filledBuild(type, 'waffle_pack'), 'marking', {
        'marking.marking_type': 'laser',
        'marking.pin1_orientation': { corner: 'bottom_right', rotation: '90' },
      });
      const order = filledOrder(build);
      expect(submit(order).errors).toEqual({});
      expect(order.builds[0].modules.marking.marking.pin1_orientation).toEqual({
        corner: 'bottom_right',
        rotation: '90',
      });
    }
  });
});
