// FieldEditorValidation component tests

import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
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
    
    expect(screen.getByRole('checkbox', { name: /required field/i })).toBeInTheDocument();
  });

  it('shows checked required checkbox when field is required', () => {
    const field = createField({ validation: { required: true } });
    const onUpdate = vi.fn();
    
    render(<FieldEditorValidation field={field} onUpdate={onUpdate} />);
    
    const checkbox = screen.getByRole('checkbox', { name: /required field/i });
    expect(checkbox).toBeChecked();
  });

  it('shows unchecked required checkbox when field is not required', () => {
    const field = createField({ validation: { required: false } });
    const onUpdate = vi.fn();
    
    render(<FieldEditorValidation field={field} onUpdate={onUpdate} />);
    
    const checkbox = screen.getByRole('checkbox', { name: /required field/i });
    expect(checkbox).not.toBeChecked();
  });

  it('calls onUpdate when required is toggled', async () => {
    const user = userEvent.setup();
    const field = createField();
    const onUpdate = vi.fn();
    
    render(<FieldEditorValidation field={field} onUpdate={onUpdate} />);
    
    const checkbox = screen.getByRole('checkbox', { name: /required field/i });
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
    
    expect(screen.getByPlaceholderText(/no minimum/i)).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/no maximum/i)).toBeInTheDocument();
  });

  it('does not show min/max inputs for text fields', () => {
    const field = createField({ type: 'text' });
    const onUpdate = vi.fn();
    
    render(<FieldEditorValidation field={field} onUpdate={onUpdate} />);
    
    expect(screen.queryByPlaceholderText(/no minimum/i)).not.toBeInTheDocument();
    expect(screen.queryByPlaceholderText(/no maximum/i)).not.toBeInTheDocument();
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

  it('calls onUpdate when min is changed', () => {
    const field = createField({ type: 'number' });
    const onUpdate = vi.fn();
    
    render(<FieldEditorValidation field={field} onUpdate={onUpdate} />);
    
    const minInput = screen.getByPlaceholderText(/no minimum/i);
    
    // Simulate user changing the value
    fireEvent.change(minInput, { target: { value: '5' } });
    
    // Verify onUpdate was called with min: 5
    expect(onUpdate).toHaveBeenCalledWith({
      ...field,
      validation: { min: 5 },
    });
  });

  it('calls onUpdate when max is changed', () => {
    const field = createField({ type: 'number' });
    const onUpdate = vi.fn();
    
    render(<FieldEditorValidation field={field} onUpdate={onUpdate} />);
    
    const maxInput = screen.getByPlaceholderText(/no maximum/i);
    
    // Simulate user changing the value
    fireEvent.change(maxInput, { target: { value: '50' } });
    
    // Verify onUpdate was called with max: 50
    expect(onUpdate).toHaveBeenCalledWith({
      ...field,
      validation: { max: 50 },
    });
  });
});

describe('FieldEditorValidation accessible names', () => {
  it('labels the number limits and the custom messages', () => {
    render(
      <FieldEditorValidation
        field={{ id: 'n', type: 'number', label: 'N', validation: { required: true, min: 1, max: 5 } }}
        onUpdate={vi.fn()}
      />
    );
    for (const name of ['Custom error message', 'Min', 'Max', 'Min error message', 'Max error message']) {
      expect(screen.getByRole(name === 'Min' || name === 'Max' ? 'spinbutton' : 'textbox', { name })).toBeInTheDocument();
    }
  });

  it('labels the pattern inputs', () => {
    render(
      <FieldEditorValidation
        field={{ id: 't', type: 'text', label: 'T', validation: { pattern: '^a$' } }}
        onUpdate={vi.fn()}
      />
    );
    expect(screen.getByRole('textbox', { name: 'Pattern (regex)' })).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Pattern error message' })).toBeInTheDocument();
  });
});
