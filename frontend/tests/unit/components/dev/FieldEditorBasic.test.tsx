import { describe, it, expect, vi } from 'vitest';
import { useState } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { FieldEditorBasic } from '@/components/dev/FieldEditorBasic';
import type { FormField } from '@/lib/forms/types';

function Harness({ initial, takenIds = [], onChange = vi.fn() }: { initial: FormField; takenIds?: string[]; onChange?: (f: FormField) => void }) {
  const [field, setField] = useState(initial);
  return (
    <FieldEditorBasic
      field={field}
      takenIds={takenIds}
      onUpdate={(next) => {
        setField(next);
        onChange(next);
      }}
    />
  );
}

const fresh: FormField = { id: 'new_field', idAuto: true, type: 'text', label: 'New Field', validation: {} };
const idBox = () => screen.getByRole('textbox', { name: 'Field ID' });
const labelBox = () => screen.getByRole('textbox', { name: /label/i });

describe('FieldEditorBasic field ids', () => {
  it('fills the id in from the label for a new field', async () => {
    render(<Harness initial={fresh} />);
    await userEvent.clear(labelBox());
    await userEvent.type(labelBox(), 'First name');
    expect(idBox()).toHaveValue('first_name');
  });

  it('keeps the auto id unique within the form', async () => {
    render(<Harness initial={fresh} takenIds={['first_name']} />);
    await userEvent.clear(labelBox());
    await userEvent.type(labelBox(), 'First name');
    expect(idBox()).toHaveValue('first_name_2');
  });

  it('stops following the label once the id is edited by hand', async () => {
    render(<Harness initial={fresh} />);
    await userEvent.clear(idBox());
    await userEvent.type(idBox(), 'fname');
    await userEvent.clear(labelBox());
    await userEvent.type(labelBox(), 'Given name');
    expect(idBox()).toHaveValue('fname');
  });

  it('never renames the id of a saved field when its label changes', async () => {
    render(<Harness initial={{ id: 'first_name', type: 'text', label: 'First name' }} />);
    await userEvent.type(labelBox(), ' (legal)');
    expect(idBox()).toHaveValue('first_name');
  });

  it('flags an id that another field in this form already uses', async () => {
    render(<Harness initial={{ id: 'notes', type: 'text', label: 'Notes' }} takenIds={['email']} />);
    await userEvent.clear(idBox());
    await userEvent.type(idBox(), 'email');
    expect(idBox()).toHaveAttribute('aria-invalid', 'true');
    expect(idBox()).toHaveAccessibleDescription('Another field in this form already uses this ID');
  });

  it('does not flag a unique id', () => {
    render(<Harness initial={{ id: 'notes', type: 'text', label: 'Notes' }} takenIds={['email']} />);
    expect(idBox()).toHaveAttribute('aria-invalid', 'false');
  });
});

describe('FieldEditorBasic confidential flag', () => {
  it('marks a field confidential and back again, with an explanation', async () => {
    const onChange = vi.fn();
    render(<Harness initial={fresh} onChange={onChange} />);
    const box = screen.getByRole('checkbox', { name: 'Confidential (ITAR controlled)' });

    expect(box).not.toBeChecked();
    expect(box).toHaveAccessibleDescription(/verified US persons/);

    await userEvent.click(box);
    expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ confidential: true }));
    expect(box).toBeChecked();

    await userEvent.click(box);
    expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ confidential: false }));
  });
});

describe('FieldEditorBasic accessible names', () => {
  it('names every control by its visible label, not its placeholder', () => {
    render(<Harness initial={fresh} />);
    expect(screen.getByRole('combobox', { name: 'Type' })).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Placeholder' })).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Help Text' })).toBeInTheDocument();
  });
});

describe('FieldEditorBasic visible labels (#102)', () => {
  it.each(['Type', 'Placeholder', 'Help Text'])('ties the visible "%s" label to its control', (text) => {
    const { container } = render(<Harness initial={fresh} />);
    const label = Array.from(container.querySelectorAll('label')).find(el => el.textContent === text);
    expect(label).toBeDefined();
    expect(label!.htmlFor).not.toBe('');
    expect(document.getElementById(label!.htmlFor)).not.toBeNull();
  });
});
