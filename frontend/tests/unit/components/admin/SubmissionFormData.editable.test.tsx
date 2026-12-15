// Editable form-data fields in the admin dialog (#251): every field type
// becomes a real input once the submission's schema has loaded.

import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { SubmissionFormData } from '@/components/admin/SubmissionFormData';
import type { FormSchema } from '@/lib/forms/types';

const submission = {
  id: 's1',
  form_data: { die: { note: 'Original', count: 2, material: 'silicon' } },
} as any;

const schema: FormSchema = {
  id: 'form-1',
  name: 'Test form',
  slug: 'test-form',
  version: 1,
  steps: [
    {
      id: 'die',
      title: 'Die',
      fields: [
        { id: 'note', type: 'text', label: 'Note' },
        { id: 'count', type: 'number', label: 'Count' },
        {
          id: 'material',
          type: 'select',
          label: 'Material',
          options: [
            { value: 'silicon', label: 'Silicon' },
            { value: 'gaas', label: 'GaAs' },
          ],
        },
      ],
    },
  ],
  created_at: 't',
  updated_at: 't',
  created_by: 'u',
} as any;

describe('SubmissionFormData editable mode', () => {
  it('renders read-only values by default, even with a schema available', () => {
    render(<SubmissionFormData submission={submission} schema={schema} />);
    expect(screen.getByText('Original')).toBeInTheDocument();
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
  });

  it('falls back to read-only values when editable but the schema has not loaded yet', () => {
    render(<SubmissionFormData submission={submission} editable onFieldChange={vi.fn()} />);
    expect(screen.getByText('Original')).toBeInTheDocument();
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
  });

  it('renders a text input for a text field when editable, keyed by "step.field"', async () => {
    const onFieldChange = vi.fn();
    render(<SubmissionFormData submission={submission} editable schema={schema} onFieldChange={onFieldChange} />);

    const input = screen.getByLabelText('Note') as HTMLInputElement;
    expect(input).toHaveValue('Original');

    await userEvent.type(input, '!');
    expect(onFieldChange).toHaveBeenLastCalledWith('die.note', 'Original!');
  });

  it('renders a number input for a number field and reports a numeric value', () => {
    const onFieldChange = vi.fn();
    render(<SubmissionFormData submission={submission} editable schema={schema} onFieldChange={onFieldChange} />);

    const input = screen.getByLabelText('Count') as HTMLInputElement;
    expect(input).toHaveValue(2);

    fireEvent.change(input, { target: { value: '5' } });
    expect(onFieldChange).toHaveBeenLastCalledWith('die.count', 5);
  });

  it('renders a select field with its options and reports the chosen value', async () => {
    const onFieldChange = vi.fn();
    render(<SubmissionFormData submission={submission} editable schema={schema} onFieldChange={onFieldChange} />);

    const combobox = screen.getByRole('combobox', { name: 'Material' });

    await userEvent.click(combobox);
    await userEvent.click(await screen.findByRole('option', { name: 'GaAs' }));
    expect(onFieldChange).toHaveBeenLastCalledWith('die.material', 'gaas');
  });

  it('renders an editable group of rows with Add another', () => {
    const withGroup = { id: 's2', form_data: { die: { rows: [{ lot: 'LOT-A' }] } } } as any;
    const groupSchema: FormSchema = {
      ...schema,
      steps: [
        {
          id: 'die',
          title: 'Die',
          fields: [{ id: 'rows', type: 'group', label: 'Rows', children: [{ id: 'lot', type: 'text', label: 'Lot' }] }],
        },
      ],
    } as any;

    render(<SubmissionFormData submission={withGroup} editable schema={groupSchema} onFieldChange={vi.fn()} />);
    expect(screen.getByRole('button', { name: /add another/i })).toBeInTheDocument();
    expect(screen.getByLabelText('Lot')).toHaveValue('LOT-A');
  });

  it('renders fine without an onFieldChange handler', async () => {
    render(<SubmissionFormData submission={submission} editable schema={schema} />);
    await userEvent.type(screen.getByLabelText('Note'), '!');
    expect(screen.getByLabelText('Note')).toBeInTheDocument();
  });

  it('treats a submission with no form data as empty, and a step missing from it as blank', () => {
    const empty = { id: 's4', form_data: null } as any;
    render(<SubmissionFormData submission={empty} editable schema={schema} onFieldChange={vi.fn()} />);
    expect(screen.getByLabelText('Note')).toHaveValue('');
  });

  it('does not render a step hidden by conditional visibility', () => {
    const hiddenSchema: FormSchema = {
      ...schema,
      steps: [
        ...schema.steps,
        {
          id: 'hidden',
          title: 'Hidden step',
          showIf: [{ field: 'die.material', operator: 'eq', value: 'gaas' }],
          fields: [{ id: 'extra', type: 'text', label: 'Extra' }],
        },
      ],
    } as any;

    render(<SubmissionFormData submission={submission} editable schema={hiddenSchema} onFieldChange={vi.fn()} />);
    expect(screen.queryByText('Hidden step')).not.toBeInTheDocument();
    expect(screen.queryByLabelText('Extra')).not.toBeInTheDocument();
  });

  it('shows a refused answer next to its field', () => {
    render(<SubmissionFormData submission={submission} editable schema={schema} errors={{ 'die.note': 'Note is required' }} />);
    expect(screen.getByText('Note is required')).toBeInTheDocument();
    expect(screen.getByLabelText('Note')).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByLabelText('Count')).toHaveAttribute('aria-invalid', 'false');
  });
});
