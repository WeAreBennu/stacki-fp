// Editable form-data fields in the admin dialog (#251).

import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { SubmissionFormData } from '@/components/admin/SubmissionFormData';

const submission = {
  id: 's1',
  form_data: { die: { note: 'Original', count: 2 } },
} as any;

describe('SubmissionFormData editable mode', () => {
  it('renders read-only values by default', () => {
    render(<SubmissionFormData submission={submission} />);
    expect(screen.getByText('Original')).toBeInTheDocument();
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
  });

  it('renders a text input for a scalar field when editable, and reports edits with its "step.field" key', async () => {
    const onFieldChange = vi.fn();
    render(<SubmissionFormData submission={submission} editable onFieldChange={onFieldChange} />);

    const input = screen.getByLabelText('note') as HTMLInputElement;
    expect(input).toHaveValue('Original');

    await userEvent.type(input, '!');
    expect(onFieldChange).toHaveBeenLastCalledWith('die.note', 'Original!');
  });

  it('renders a number input for a numeric field and reports a numeric value', async () => {
    const onFieldChange = vi.fn();
    render(<SubmissionFormData submission={submission} editable onFieldChange={onFieldChange} />);

    const input = screen.getByLabelText('count') as HTMLInputElement;
    expect(input).toHaveValue(2);

    fireEvent.change(input, { target: { value: '5' } });
    expect(onFieldChange).toHaveBeenLastCalledWith('die.count', 5);
  });

  it('renders a null scalar field as an empty input', () => {
    const withNull = { id: 's3', form_data: { die: { note: null } } } as any;
    render(<SubmissionFormData submission={withNull} editable onFieldChange={vi.fn()} />);
    expect(screen.getByLabelText('note')).toHaveValue('');
  });

  it('keeps group rows read-only even when editable', () => {
    const withGroup = { id: 's2', form_data: { die: { rows: [{ lot: 'LOT-A' }] } } } as any;
    render(<SubmissionFormData submission={withGroup} editable onFieldChange={vi.fn()} />);
    expect(screen.getByRole('table', { name: 'rows' })).toBeInTheDocument();
  });
});
