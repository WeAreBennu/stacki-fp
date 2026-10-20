import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { FieldEditorBasic } from '@/components/dev/FieldEditorBasic';
import type { FormField } from '@/lib/forms/types';

const field: FormField = { id: 'f', type: 'text', label: 'F' };

describe('FieldEditorBasic group type', () => {
  it('offers the group type at top level and hides it for group children', async () => {
    const { unmount } = render(<FieldEditorBasic field={field} takenIds={[]} onUpdate={vi.fn()} />);
    await userEvent.click(screen.getByRole('combobox', { name: 'Type' }));
    expect(screen.getByRole('option', { name: 'Repeatable Rows (Group)' })).toBeInTheDocument();
    unmount();

    render(<FieldEditorBasic field={field} takenIds={[]} onUpdate={vi.fn()} allowGroup={false} />);
    await userEvent.click(screen.getByRole('combobox', { name: 'Type' }));
    expect(screen.queryByRole('option', { name: 'Repeatable Rows (Group)' })).not.toBeInTheDocument();
  });

  it('gives a field changed to a group an empty child list and the default row limits', async () => {
    const onUpdate = vi.fn();
    render(<FieldEditorBasic field={field} takenIds={[]} onUpdate={onUpdate} />);
    await userEvent.click(screen.getByRole('combobox', { name: 'Type' }));
    await userEvent.click(screen.getByRole('option', { name: 'Repeatable Rows (Group)' }));
    expect(onUpdate).toHaveBeenLastCalledWith(
      expect.objectContaining({ type: 'group', children: [], minRows: 1, maxRows: 25 })
    );
  });
});
