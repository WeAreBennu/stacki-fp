import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { FieldEditorValidation } from '@/components/dev/FieldEditorValidation';
import { QUICK_TEXT_PATTERNS } from '@/lib/forms/quickPatterns';

const base = (type: string, validation: Record<string, unknown> = {}) =>
  ({ id: 'f1', type, label: 'F', validation }) as never;

describe('FieldEditorValidation (coverage)', () => {
  it('writes a custom required message', () => {
    const onUpdate = vi.fn();
    render(<FieldEditorValidation field={base('text', { required: true })} onUpdate={onUpdate} />);
    fireEvent.change(screen.getByLabelText('Custom error message'), { target: { value: 'Name please' } });
    expect(onUpdate).toHaveBeenCalledWith(
      expect.objectContaining({ validation: expect.objectContaining({ required: true, requiredMessage: 'Name please' }) })
    );
  });

  it('clearing the minimum stores undefined and the min message can be written', () => {
    const onUpdate = vi.fn();
    render(<FieldEditorValidation field={base('number', { min: 2, minMessage: 'old' })} onUpdate={onUpdate} />);
    fireEvent.change(screen.getByLabelText('Min'), { target: { value: '' } });
    expect(onUpdate).toHaveBeenLastCalledWith(
      expect.objectContaining({ validation: expect.objectContaining({ min: undefined }) })
    );
    fireEvent.change(screen.getByLabelText('Min error message'), { target: { value: 'Too small' } });
    expect(onUpdate).toHaveBeenLastCalledWith(
      expect.objectContaining({ validation: expect.objectContaining({ minMessage: 'Too small' }) })
    );
  });

  it('clearing the maximum stores undefined and the max message can be written', () => {
    const onUpdate = vi.fn();
    render(<FieldEditorValidation field={base('number', { max: 9 })} onUpdate={onUpdate} />);
    fireEvent.change(screen.getByLabelText('Max'), { target: { value: '' } });
    expect(onUpdate).toHaveBeenLastCalledWith(
      expect.objectContaining({ validation: expect.objectContaining({ max: undefined }) })
    );
    fireEvent.change(screen.getByLabelText('Max error message'), { target: { value: 'Too big' } });
    expect(onUpdate).toHaveBeenLastCalledWith(
      expect.objectContaining({ validation: expect.objectContaining({ maxMessage: 'Too big' }) })
    );
  });

  it('a numeric max is parsed as a number', () => {
    const onUpdate = vi.fn();
    render(<FieldEditorValidation field={base('number')} onUpdate={onUpdate} />);
    fireEvent.change(screen.getByLabelText('Max'), { target: { value: '12' } });
    expect(onUpdate).toHaveBeenLastCalledWith(
      expect.objectContaining({ validation: expect.objectContaining({ max: 12 }) })
    );
  });

  it('shows the pattern message box only once a pattern exists and can write it', () => {
    const onUpdate = vi.fn();
    const { rerender } = render(<FieldEditorValidation field={base('text')} onUpdate={onUpdate} />);
    expect(screen.queryByLabelText('Pattern error message')).toBeNull();

    rerender(<FieldEditorValidation field={base('text', { pattern: '^a$' })} onUpdate={onUpdate} />);
    fireEvent.change(screen.getByLabelText('Pattern (regex)'), { target: { value: '^b$' } });
    expect(onUpdate).toHaveBeenLastCalledWith(
      expect.objectContaining({ validation: expect.objectContaining({ pattern: '^b$' }) })
    );
    fireEvent.change(screen.getByLabelText('Pattern error message'), { target: { value: 'Letters only' } });
    expect(onUpdate).toHaveBeenLastCalledWith(
      expect.objectContaining({ validation: expect.objectContaining({ patternMessage: 'Letters only' }) })
    );
  });

  it('applies a quick pattern preset to both pattern and message', async () => {
    const user = userEvent.setup();
    const onUpdate = vi.fn();
    render(<FieldEditorValidation field={base('email')} onUpdate={onUpdate} />);
    const preset = QUICK_TEXT_PATTERNS[0];
    await user.click(screen.getByRole('button', { name: preset.label }));
    expect(onUpdate).toHaveBeenNthCalledWith(1, expect.objectContaining({ validation: expect.objectContaining({ pattern: preset.pattern }) }));
    expect(onUpdate).toHaveBeenNthCalledWith(2, expect.objectContaining({ validation: expect.objectContaining({ patternMessage: preset.message }) }));
  });

  it('shows the validation summary with each active rule and its default message', () => {
    render(
      <FieldEditorValidation
        field={base('number', { required: true, min: 1, max: 5, pattern: '^\\d+$' })}
        onUpdate={vi.fn()}
      />
    );
    expect(screen.getByText('Validation Rules:')).toBeInTheDocument();
    expect(screen.getByText(/Required: This field is required/)).toBeInTheDocument();
    expect(screen.getByText(/Min 1: Value must be at least 1/)).toBeInTheDocument();
    expect(screen.getByText(/Max 5: Value must be at most 5/)).toBeInTheDocument();
  });

  it('hides pattern and quick-pattern controls for non-text types', () => {
    render(<FieldEditorValidation field={base('checkbox')} onUpdate={vi.fn()} />);
    expect(screen.queryByLabelText('Pattern (regex)')).toBeNull();
    expect(screen.queryByText('Quick patterns')).toBeNull();
    expect(screen.queryByLabelText('Min')).toBeNull();
  });
});
