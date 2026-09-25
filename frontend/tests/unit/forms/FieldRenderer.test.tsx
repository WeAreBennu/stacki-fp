import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { FieldRenderer } from '@/components/forms/FieldRenderer';
import type { FormField } from '@/lib/forms/types';

const context = { formData: {}, currentStep: 0 };

describe('FieldRenderer unit', () => {
  it('delegates to UnitConverter, wiring value/unit and showing live conversions', () => {
    const field: FormField = {
      id: 'wafer_thickness',
      type: 'unit',
      label: 'Wafer Thickness',
      units: [
        { label: 'Microns', value: 'um', conversionFactor: 1 },
        { label: 'Mils', value: 'mil', conversionFactor: 25.4 },
      ],
    };

    render(
      <FieldRenderer
        field={field}
        value={{ value: 100, unit: 'um' }}
        onChange={vi.fn()}
        context={context}
      />
    );

    expect(screen.getByText('3.937 Mils')).toBeInTheDocument();
  });
});

describe('FieldRenderer checkbox', () => {
  it('renders one checkbox per option, labeled with the option label', () => {
    const field: FormField = {
      id: 'service_type',
      type: 'checkbox',
      label: 'Services Required',
      options: [
        { label: 'Back Grinding', value: 'back_grinding' },
        { label: 'Dicing', value: 'dicing' },
      ],
    };

    render(<FieldRenderer field={field} value={[]} onChange={vi.fn()} context={context} />);

    expect(screen.getByRole('checkbox', { name: 'Back Grinding' })).toBeInTheDocument();
    expect(screen.getByRole('checkbox', { name: 'Dicing' })).toBeInTheDocument();
    expect(screen.getAllByRole('checkbox')).toHaveLength(2);
  });

  it('renders a single toggle checkbox labeled with the field label when there are no options', () => {
    const field: FormField = {
      id: 'wire_bonding',
      type: 'checkbox',
      label: 'Wire Bonding Required',
    };

    render(<FieldRenderer field={field} value={false} onChange={vi.fn()} context={context} />);

    expect(screen.getAllByRole('checkbox')).toHaveLength(1);
    expect(screen.getByRole('checkbox', { name: 'Wire Bonding Required' })).toBeInTheDocument();
  });

  it('groups a multi-option checkbox field under a properly labeled fieldset/legend', () => {
    const field: FormField = {
      id: 'service_type',
      type: 'checkbox',
      label: 'Services Required',
      validation: { required: true },
      options: [
        { label: 'Back Grinding', value: 'back_grinding' },
        { label: 'Dicing', value: 'dicing' },
      ],
    };

    render(<FieldRenderer field={field} value={[]} onChange={vi.fn()} context={context} />);

    // The overall question ("Services Required") must be programmatically
    // associated with the checkbox group, not just a floating <label> whose
    // htmlFor points at an id that doesn't exist on any element - that's
    // invisible to screen readers (WCAG 1.3.1/4.1.2).
    const group = screen.getByRole('group', { name: /Services Required/ });
    expect(group.tagName).toBe('FIELDSET');
    expect(screen.getByRole('checkbox', { name: 'Back Grinding' })).toBeInTheDocument();
  });
});

describe('FieldRenderer radio', () => {
  it('groups radio options under a properly labeled fieldset/legend', () => {
    const field: FormField = {
      id: 'wafer_type',
      type: 'radio',
      label: 'Wafer Type',
      options: [
        { label: 'Silicon', value: 'silicon' },
        { label: 'GaAs', value: 'gaas' },
      ],
    };

    render(<FieldRenderer field={field} value="" onChange={vi.fn()} context={context} />);

    const group = screen.getByRole('group', { name: /Wafer Type/ });
    expect(group.tagName).toBe('FIELDSET');
    expect(screen.getByRole('radio', { name: 'Silicon' })).toBeInTheDocument();
  });
});

describe('FieldRenderer confidential fields', () => {
  it('marks a confidential field in its label, and only that field', () => {
    const field: FormField = { id: 'die_spec', type: 'text', label: 'Die spec', confidential: true };
    const { rerender } = render(<FieldRenderer field={field} value="" onChange={vi.fn()} context={context} />);
    expect(screen.getByLabelText(/Die spec/)).toHaveAccessibleName('Die spec Confidential');

    rerender(<FieldRenderer field={{ ...field, confidential: false }} value="" onChange={vi.fn()} context={context} />);
    expect(screen.queryByText('Confidential')).not.toBeInTheDocument();
  });
});
