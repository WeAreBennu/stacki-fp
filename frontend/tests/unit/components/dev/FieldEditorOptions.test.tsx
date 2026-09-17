import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { FieldEditorOptions } from '@/components/dev/FieldEditorOptions';
import type { FormField } from '@/lib/forms/types';

describe('FieldEditorOptions', () => {
  it('renders nothing for a field type with no options or units', () => {
    const field: FormField = { id: 'f1', type: 'text', label: 'Name' };

    const { container } = render(<FieldEditorOptions field={field} onUpdate={vi.fn()} />);

    expect(container).toBeEmptyDOMElement();
  });

  it('adds a new option row for a select field and reports it via onUpdate', async () => {
    const user = userEvent.setup();
    const onUpdate = vi.fn();
    const field: FormField = { id: 'f1', type: 'select', label: 'Service', options: [] };

    render(<FieldEditorOptions field={field} onUpdate={onUpdate} />);

    await user.click(screen.getByRole('button', { name: '+ Add Option' }));

    expect(onUpdate).toHaveBeenCalledWith({ ...field, options: [{ label: '', value: '' }] });
  });

  it('adds the first option row when a select field has no options yet', async () => {
    const user = userEvent.setup();
    const onUpdate = vi.fn();
    const field: FormField = { id: 'f1', type: 'select', label: 'Service' };

    render(<FieldEditorOptions field={field} onUpdate={onUpdate} />);

    await user.click(screen.getByRole('button', { name: '+ Add Option' }));

    expect(onUpdate).toHaveBeenCalledWith({ ...field, options: [{ label: '', value: '' }] });
  });

  it('adds the first unit row when a unit field has no units yet', async () => {
    const user = userEvent.setup();
    const onUpdate = vi.fn();
    const field: FormField = { id: 'f1', type: 'unit', label: 'Thickness' };

    render(<FieldEditorOptions field={field} onUpdate={onUpdate} />);

    await user.click(screen.getByRole('button', { name: '+ Add Unit' }));

    expect(onUpdate).toHaveBeenCalledWith({
      ...field,
      units: [{ label: '', value: '', conversionFactor: 1 }],
    });
  });

  it('adds a new unit row for a unit field and reports it via onUpdate', async () => {
    const user = userEvent.setup();
    const onUpdate = vi.fn();
    const field: FormField = { id: 'f1', type: 'unit', label: 'Thickness', units: [] };

    render(<FieldEditorOptions field={field} onUpdate={onUpdate} />);

    await user.click(screen.getByRole('button', { name: '+ Add Unit' }));

    expect(onUpdate).toHaveBeenCalledWith({
      ...field,
      units: [{ label: '', value: '', conversionFactor: 1 }],
    });
  });
});
