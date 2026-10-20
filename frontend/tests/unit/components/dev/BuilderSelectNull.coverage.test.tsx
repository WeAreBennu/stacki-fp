import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';

// Base UI may report a cleared select as null. The real select gives no way
// to clear it from a test, so this stand-in exposes a "Clear" button per select.
vi.mock('@/components/ui/select', () => ({
  Select: ({ onValueChange, children }: { onValueChange: (v: unknown) => void; children: ReactNode }) => (
    <div>
      <button type="button" onClick={() => onValueChange(null)}>
        Clear
      </button>
      {children}
    </div>
  ),
  SelectTrigger: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  SelectValue: ({ children }: { children?: ReactNode }) => <span>{children}</span>,
  SelectContent: () => null,
  SelectItem: () => null,
}));

import { ConditionRow } from '@/components/dev/ConditionRow';
import { GroupToggleEditor } from '@/components/dev/GroupToggleEditor';
import { LabeledSelect } from '@/components/dev/LabeledSelect';

describe('selects reporting a cleared value', () => {
  it('ConditionRow ignores a cleared field', async () => {
    const onUpdate = vi.fn();
    render(
      <ConditionRow
        index={0}
        condition={{ field: 's.a', operator: 'eq', value: '' }}
        availableFields={[{ stepId: 's', stepTitle: 'S', fieldId: 'a', fieldLabel: 'A', fieldType: 'text' }]}
        onUpdate={onUpdate}
        onDelete={vi.fn()}
      />
    );
    await userEvent.click(screen.getAllByRole('button', { name: 'Clear' })[0]);
    expect(onUpdate).not.toHaveBeenCalled();
  });

  it('GroupToggleEditor records a cleared child as no child', async () => {
    const onUpdate = vi.fn();
    render(
      <GroupToggleEditor
        field={{
          id: 'g',
          type: 'group',
          label: 'G',
          children: [{ id: 'lot', type: 'text', label: 'Lot' }],
          rowToggles: [{ id: 't', label: 'T', childId: 'lot', mode: 'shared' }],
        }}
        onUpdate={onUpdate}
      />
    );
    await userEvent.click(screen.getAllByRole('button', { name: 'Clear' })[0]);
    expect(onUpdate.mock.calls[0][0].rowToggles[0].childId).toBe('');
  });

  it('LabeledSelect reports a cleared value as empty', async () => {
    const onChange = vi.fn();
    render(<LabeledSelect id="x" label="X" value="a" options={[{ value: 'a', label: 'A' }]} onChange={onChange} />);
    await userEvent.click(screen.getByRole('button', { name: 'Clear' }));
    expect(onChange).toHaveBeenCalledWith('');
  });
});
