import { describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { axe } from 'vitest-axe';
import { FieldRenderer } from '@/components/forms/FieldRenderer';
import { BUILD_SHEET_MODULES } from '@/lib/flows/modules';
import { formatPin1Orientation, isPin1OrientationValue } from '@/lib/forms/pin1Orientation';
import { validateStepFields } from '@/lib/forms/stepValidation';
import type { FormField, FormSchema } from '@/lib/forms/types';
import { validateDraftData, validateSubmission } from '@/lib/forms/submissionValidation';
import { stringifyFieldValue } from '@/lib/pdf/fieldValue';
import { filledBuild, filledOrder, submit, withModule } from '../../lib/flows/qpSheets/sheetFixtures';

const LABEL = 'Pin 1 corner and how the marking sits relative to it';
const BOTH_PARTS = `${LABEL}: select both the Pin 1 corner and the marking orientation`;

const pin1Field: FormField = {
  id: 'pin1_orientation',
  type: 'pin1_orientation',
  label: LABEL,
  validation: { required: true },
};
const optionalPin1: FormField = { ...pin1Field, validation: { required: false } };
const schemaOf = (field: FormField) =>
  ({ steps: [{ id: 'marking', title: 'Marking', fields: [field] }] }) as unknown as FormSchema;
const MALFORMED = [
  'Top left, horizontal',
  ['top_left'],
  {},
  { corner: 'middle' },
  { corner: 'top_left', rotation: 90 },
  { corner: 'top_left', rotation: '0', note: 'x' },
];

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

    await userEvent.click(screen.getByRole('radio', { name: '90 deg (clockwise)' }));
    expect(onChange).toHaveBeenLastCalledWith({ rotation: '90' });

    await userEvent.click(screen.getByRole('radio', { name: 'Top-right' }));
    expect(onChange).toHaveBeenLastCalledWith({ corner: 'top_right' });

    rerender(
      <FieldRenderer
        field={pin1Field}
        value={{ corner: 'top_right', rotation: '0' }}
        onChange={onChange}
        context={{ formData: {}, currentStep: 0 }}
      />,
    );

    expect(screen.getByRole('radio', { name: 'Top-right' })).toBeChecked();
    await userEvent.click(screen.getByRole('radio', { name: '90 deg (clockwise)' }));
    expect(onChange).toHaveBeenLastCalledWith({ corner: 'top_right', rotation: '90' });
  });

  it('keeps the part already picked and shows only that part', async () => {
    const onChange = vi.fn();
    const show = (value: unknown) => (
      <FieldRenderer field={pin1Field} value={value} onChange={onChange} context={{ formData: {}, currentStep: 0 }} />
    );
    const checked = () => screen.getAllByRole('radio', { checked: true }).map((b) => b.getAttribute('aria-label'));
    const { rerender } = render(show({ corner: 'top_right' }));
    expect(checked()).toEqual(['Top-right']);
    expect(screen.getByRole('radio', { name: 'Top-right' })).toHaveTextContent(/^Top-right$/);
    expect(screen.queryByText('MARKING')).toBeNull();
    await userEvent.click(screen.getByRole('radio', { name: '180 deg (upside down)' }));
    expect(onChange).toHaveBeenLastCalledWith({ corner: 'top_right', rotation: '180' });

    rerender(show({ rotation: '90' }));
    expect(checked()).toEqual(['90 deg (clockwise)']);
    expect(screen.getByText('MARKING')).toHaveClass('rotate-90');
    await userEvent.click(screen.getByRole('radio', { name: 'Bottom-left' }));
    expect(onChange).toHaveBeenLastCalledWith({ corner: 'bottom_left', rotation: '90' });

    rerender(show('Top left, horizontal'));
    expect(screen.queryAllByRole('radio', { checked: true })).toEqual([]);
  });

  it('groups the choices under the field label', () => {
    render(
      <FieldRenderer field={optionalPin1} value={undefined} onChange={vi.fn()} context={{ formData: {}, currentStep: 0 }} />,
    );
    const group = screen.getByRole('group', { name: LABEL });
    expect(within(group).getAllByRole('radio')).toHaveLength(8);
  });

  it.each([{ corner: 'top_left' }, { rotation: '0' }])('keeps the partial value %j in a draft but never submits it', (value) => {
    const data = { marking: { pin1_orientation: value } };
    for (const [field, message] of [[pin1Field, `${LABEL} is required`], [optionalPin1, BOTH_PARTS]] as const) {
      expect(validateDraftData(schemaOf(field), data).errors).toEqual({});
      expect(validateStepFields([field], data.marking, { skipRequired: true }).errors).toEqual({});
      expect(validateSubmission(schemaOf(field), data).errors).toEqual({ 'marking.pin1_orientation': message });
    }
  });

  it.each(MALFORMED)('rejects the malformed value %j on submit and in a draft', (value) => {
    const data = { marking: { pin1_orientation: value } };
    for (const field of [pin1Field, optionalPin1]) {
      expect(validateSubmission(schemaOf(field), data).valid).toBe(false);
      expect(validateStepFields([field], data.marking).valid).toBe(false);
      expect(validateDraftData(schemaOf(field), data).errors).toEqual({
        'marking.pin1_orientation': `${LABEL} has an invalid value`,
      });
    }
  });

  it.each([undefined, null, '', { corner: 'top_left', rotation: '0' }])('accepts %j in an optional field', (value) => {
    expect(validateSubmission(schemaOf(optionalPin1), { marking: { pin1_orientation: value } }).errors).toEqual({});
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
    expect(screen.getByRole('radio', { name: 'Bottom-left' })).toHaveAttribute('aria-disabled', 'true');
  });

  it('marks only the missing part when one part is picked, and both when neither or both are', () => {
    const invalidIn = (value: unknown) => {
      const { unmount } = render(
        <FieldRenderer field={pin1Field} value={value} onChange={vi.fn()} error="x" context={{ formData: {}, currentStep: 0 }} />,
      );
      const counts = screen.getAllByRole('radiogroup').map((g) => within(g).getAllByRole('radio').filter((r) => r.getAttribute('aria-invalid') === 'true').length);
      unmount();
      return counts;
    };
    expect(invalidIn(undefined)).toEqual([4, 4]);
    expect(invalidIn({ corner: 'top_left' })).toEqual([0, 4]);
    expect(invalidIn({ rotation: '0' })).toEqual([4, 0]);
    expect(invalidIn({ corner: 'top_left', rotation: '0' })).toEqual([4, 4]);
  });

  it('has no axe violations, empty or filled', async () => {
    for (const value of [undefined, { corner: 'top_left', rotation: '90' }]) {
      const { container, unmount } = render(
        <FieldRenderer field={pin1Field} value={value} onChange={vi.fn()} context={{ formData: {}, currentStep: 0 }} />,
      );
      expect((await axe(container)).violations).toEqual([]);
      unmount();
    }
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
