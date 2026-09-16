// FieldEditorValidation component tests

import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { FieldEditorValidation } from '@/components/dev/FieldEditorValidation';
import type { FormField } from '@/lib/forms/types';

describe('FieldEditorValidation', () => {
  const createField = (overrides = {}): FormField => ({
    id: 'test_field',
    type: 'text',
    label: 'Test Field',
    validation: {},
    ...overrides,
  });

  it('renders required checkbox', () => {
    const field = createField();
    const onUpdate = vi.fn();
    
    render(<FieldEditorValidation field={field} onUpdate={onUpdate} />);
    
    expect(screen.getByLabelText(/required field/i)).toBeInTheDocument();
  });

  it('shows checked required checkbox when field is required', () => {
    const field = createField({ validation: { required: true } });
    const onUpdate = vi.fn();
    
    render(<FieldEditorValidation field={field} onUpdate={onUpdate} />);
    
    const checkbox = screen.getByLabelText(/required field/i);
    expect(checkbox).toBeChecked();
  });

  it('shows unchecked required checkbox when field is not required', () => {
    const field = createField({ validation: { required: false } });
    const onUpdate = vi.fn();
    
    render(<FieldEditorValidation field={field} onUpdate={onUpdate} />);
    
    const checkbox = screen.getByLabelText(/required field/i);
    expect(checkbox).not.toBeChecked();
  });

  it('calls onUpdate when required is toggled', async () => {
    const user = userEvent.setup();
    const field = createField();
    const onUpdate = vi.fn();
    
    render(<FieldEditorValidation field={field} onUpdate={onUpdate} />);
    
    const checkbox = screen.getByLabelText(/required field/i);
    await user.click(checkbox);
    
    expect(onUpdate).toHaveBeenCalledWith({
      ...field,
      validation: { required: true },
    });
  });

  it('shows min/max inputs for number fields', () => {
    const field = createField({ type: 'number' });
    const onUpdate = vi.fn();
    
    render(<FieldEditorValidation field={field} onUpdate={onUpdate} />);
    
    expect(screen.getByLabelText(/^min$/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/^max$/i)).toBeInTheDocument();
  });

  it('does not show min/max inputs for text fields', () => {
    const field = createField({ type: 'text' });
    const onUpdate = vi.fn();
    
    render(<FieldEditorValidation field={field} onUpdate={onUpdate} />);
    
    expect(screen.queryByLabelText(/^min$/i)).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/^max$/i)).not.toBeInTheDocument();
  });

  it('displays current min value', () => {
    const field = createField({ 
      type: 'number',
      validation: { min: 10 }
    });
    const onUpdate = vi.fn();
    
    render(<FieldEditorValidation field={field} onUpdate={onUpdate} />);
    
    expect(screen.getByDisplayValue('10')).toBeInTheDocument();
  });

  it('displays current max value', () => {
    const field = createField({ 
      type: 'number',
      validation: { max: 100 }
    });
    const onUpdate = vi.fn();
    
    render(<FieldEditorValidation field={field} onUpdate={onUpdate} />);
    
    expect(screen.getByDisplayValue('100')).toBeInTheDocument();
  });

  it('calls onUpdate when min is changed', async () => {
    const user = userEvent.setup();
    const field = createField({ type: 'number' });
    const onUpdate = vi.fn();
    
    render(<FieldEditorValidation field={field} onUpdate={onUpdate} />);
    
    const minInput = screen.getByLabelText(/^min$/i);
    await user.type(minInput, '5');
    
    expect(onUpdate).toHaveBeenCalledWith({
      ...field,
      validation: { min: 5 },
    });
  });

  it('calls onUpdate when max is changed', async () => {
    const user = userEvent.setup();
    const field = createField({ type: 'number' });
    const onUpdate = vi.fn();
    
    render(<FieldEditorValidation field={field} onUpdate={onUpdate} />);
    
    const maxInput = screen.getByLabelText(/^max$/i);
    await user.type(maxInput, '50');
    
    expect(onUpdate).toHaveBeenCalledWith({
      ...field,
      validation: { max: 50 },
    });
  });
});
