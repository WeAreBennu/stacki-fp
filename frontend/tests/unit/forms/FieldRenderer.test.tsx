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
});
