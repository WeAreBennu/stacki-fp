import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { OptionListEditor } from '@/components/dev/OptionListEditor';

const columns = [
  { key: 'label', label: 'Label', placeholder: 'Option label' },
  { key: 'value', label: 'Value', placeholder: 'option_value' },
];

describe('OptionListEditor', () => {
  it('renders one row of inputs per existing item, pre-filled', () => {
    render(
      <OptionListEditor
        label="Options"
        rows={[{ label: 'Back Grinding', value: 'back_grinding' }]}
        columns={columns}
        onChange={vi.fn()}
      />
    );

    expect(screen.getByDisplayValue('Back Grinding')).toBeInTheDocument();
    expect(screen.getByDisplayValue('back_grinding')).toBeInTheDocument();
  });

  it('appends a blank row when Add is clicked', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    render(<OptionListEditor label="Options" rows={[]} columns={columns} onChange={onChange} />);

    await user.click(screen.getByRole('button', { name: '+ Add Option' }));

    expect(onChange).toHaveBeenCalledWith([{ label: '', value: '' }]);
  });

  it('updates a single field on a row without touching other rows', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    render(
      <OptionListEditor
        label="Options"
        rows={[
          { label: 'A', value: 'a' },
          { label: 'B', value: 'b' },
        ]}
        columns={columns}
        onChange={onChange}
      />
    );

    await user.type(screen.getByLabelText('Label for row 2'), 'X');

    expect(onChange).toHaveBeenLastCalledWith([
      { label: 'A', value: 'a' },
      { label: 'BX', value: 'b' },
    ]);
  });

  it('removes a row when its delete button is clicked', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    render(
      <OptionListEditor
        label="Options"
        rows={[
          { label: 'A', value: 'a' },
          { label: 'B', value: 'b' },
        ]}
        columns={columns}
        onChange={onChange}
      />
    );

    await user.click(screen.getByRole('button', { name: 'Delete row 1' }));

    expect(onChange).toHaveBeenCalledWith([{ label: 'B', value: 'b' }]);
  });

  it('coerces a number-typed column to a number on change', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const numberColumns = [...columns, { key: 'conversionFactor', label: 'Factor', type: 'number' as const }];

    render(
      <OptionListEditor
        label="Units"
        rows={[{ label: 'mm', value: 'mm', conversionFactor: 1 }]}
        columns={numberColumns}
        onChange={onChange}
      />
    );

    await user.clear(screen.getByLabelText('Factor for row 1'));
    await user.type(screen.getByLabelText('Factor for row 1'), '10');

    expect(onChange).toHaveBeenLastCalledWith([{ label: 'mm', value: 'mm', conversionFactor: 10 }]);
  });

  it('defaults a new row number column to 1', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const numberColumns = [...columns, { key: 'conversionFactor', label: 'Factor', type: 'number' as const }];

    render(<OptionListEditor label="Units" rows={[]} columns={numberColumns} onChange={onChange} />);

    await user.click(screen.getByRole('button', { name: '+ Add Unit' }));

    expect(onChange).toHaveBeenCalledWith([{ label: '', value: '', conversionFactor: 1 }]);
  });

  it('falls back to an empty value when a row is missing a column key', () => {
    render(
      <OptionListEditor label="Options" rows={[{ label: 'A' }]} columns={columns} onChange={vi.fn()} />
    );

    expect(screen.getByLabelText('Value for row 1')).toHaveValue('');
  });
});
