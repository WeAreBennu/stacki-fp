import { describe, it, expect, vi } from 'vitest';
import { useState, type ReactElement } from 'react';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { FieldEditor } from '@/components/dev/FieldEditor';
import { GroupEditor } from '@/components/dev/GroupEditor';
import { GroupToggleEditor } from '@/components/dev/GroupToggleEditor';
import { GroupRulesEditor } from '@/components/dev/GroupRulesEditor';
import { ConditionAggregateFields } from '@/components/dev/ConditionAggregateFields';
import { ConditionRow } from '@/components/dev/ConditionRow';
import { getAvailableFields, type AvailableField } from '@/components/dev/conditionalLogicShared';
import type { FormField, FormStep, GroupCondition } from '@/lib/forms/types';

const last = (fn: ReturnType<typeof vi.fn>) => fn.mock.calls[fn.mock.calls.length - 1][0];
const choose = async (name: string, option: string | RegExp, scope: HTMLElement = document.body) => {
  await userEvent.click(within(scope).getByRole('combobox', { name }));
  await userEvent.click(await screen.findByRole('option', { name: option }));
};

function Stateful<T>({ initial, render: view }: { initial: T; render: (v: T, set: (v: T) => void) => ReactElement }) {
  const [value, setValue] = useState(initial);
  return view(value, setValue);
}

const editorProps = {
  fieldNumber: 1,
  totalFields: 1,
  takenIds: [],
  currentStepId: 's2',
  onDelete: vi.fn(),
  onMoveUp: vi.fn(),
  onMoveDown: vi.fn(),
};

describe('FieldEditor', () => {
  const steps: FormStep[] = [
    { id: 's1', title: 'First', fields: [{ id: 'name', type: 'text', label: 'Name' }] },
    { id: 's2', title: 'Second', fields: [] },
  ];

  it('records a showIf rule added in the conditional logic editor', async () => {
    const onUpdate = vi.fn();
    const field: FormField = { id: 'note', type: 'text', label: 'Note' };
    render(<FieldEditor {...editorProps} field={field} allSteps={steps} onUpdate={onUpdate} />);
    await userEvent.click(screen.getByRole('button', { name: /Add rule/ }));
    expect(last(onUpdate).showIf).toBeDefined();
  });

  it('shows no group editor for a nested field, even of type group', () => {
    const field: FormField = { id: 'g', type: 'group', label: 'G', children: [] };
    render(<FieldEditor {...editorProps} nested field={field} allSteps={steps} onUpdate={vi.fn()} />);
    expect(screen.queryByRole('spinbutton', { name: 'Minimum rows' })).not.toBeInTheDocument();
  });
});

describe('FieldEditorBasic through FieldEditor', () => {
  it('changes the type to a plain type and edits placeholder and help text', async () => {
    const onUpdate = vi.fn();
    const field: FormField = { id: 'g', type: 'group', label: 'G', children: [] };
    render(
      <Stateful
        initial={field}
        render={(f, set) => (
          <FieldEditor {...editorProps} field={f} allSteps={[]} onUpdate={(n) => { set(n); onUpdate(n); }} />
        )}
      />
    );
    await choose('Type', 'Number');
    expect(last(onUpdate).type).toBe('number');
    await userEvent.type(screen.getByRole('textbox', { name: 'Placeholder' }), 'P');
    expect(last(onUpdate).placeholder).toBe('P');
    await userEvent.type(screen.getByRole('textbox', { name: 'Help text' }), 'H');
    expect(last(onUpdate).helpText).toBe('H');
  });
});

describe('GroupEditor child order and limits', () => {
  const group: FormField = {
    id: 'rows',
    type: 'group',
    label: 'Rows',
    children: [
      { id: 'a', type: 'text', label: 'Alpha' },
      { id: 'b', type: 'text', label: 'Beta' },
    ],
  };

  it('moves children down and up, and edits a child', async () => {
    const onUpdate = vi.fn();
    render(
      <Stateful
        initial={group}
        render={(f, set) => (
          <GroupEditor field={f} allSteps={[]} currentStepId="s" onUpdate={(n) => { set(n); onUpdate(n); }} />
        )}
      />
    );
    await userEvent.click(screen.getAllByTitle('Move down')[0]);
    expect(last(onUpdate).children.map((c: FormField) => c.id)).toEqual(['b', 'a']);
    await userEvent.click(screen.getAllByTitle('Move up')[1]);
    expect(last(onUpdate).children.map((c: FormField) => c.id)).toEqual(['a', 'b']);
    await userEvent.type(screen.getByDisplayValue('Beta'), 'X');
    expect(last(onUpdate).children[1].label).toBe('BetaX');
  });

  it('shows empty limits for a group without them and records a minimum', async () => {
    const onUpdate = vi.fn();
    const bare: FormField = { id: 'rows', type: 'group', label: 'Rows' };
    render(<GroupEditor field={bare} allSteps={[]} currentStepId="s" onUpdate={onUpdate} />);
    const min = screen.getByRole('spinbutton', { name: 'Minimum rows' });
    expect(min).toHaveValue(null);
    await userEvent.type(min, '3');
    expect(last(onUpdate).minRows).toBe(3);
  });
});

describe('GroupToggleEditor details', () => {
  it('disables Add row toggle for a group without children', () => {
    render(<GroupToggleEditor field={{ id: 'g', type: 'group', label: 'G' }} onUpdate={vi.fn()} />);
    expect(screen.getByRole('button', { name: 'Add row toggle' })).toBeDisabled();
  });

  it('skips a taken toggle id and edits only the toggle it belongs to', async () => {
    const onUpdate = vi.fn();
    const field: FormField = {
      id: 'g',
      type: 'group',
      label: 'G',
      children: [
        { id: 'lot', type: 'text', label: 'Lot' },
        { id: 'wafer', type: 'text', label: 'Wafer' },
      ],
      rowToggles: [{ id: 'toggle_2', label: 'Existing', childId: 'lot', mode: 'shared' }],
    };
    render(
      <Stateful
        initial={field}
        render={(f, set) => <GroupToggleEditor field={f} onUpdate={(n) => { set(n); onUpdate(n); }} />}
      />
    );
    await userEvent.click(screen.getByRole('button', { name: 'Add row toggle' }));
    expect(last(onUpdate).rowToggles.map((t: { id: string }) => t.id)).toEqual(['toggle_2', 'toggle_3']);
    await choose('Toggle child', 'Wafer', screen.getAllByRole('combobox', { name: 'Toggle child' })[1].parentElement!);
    await choose('Toggle mode', 'Waive (not needed)', screen.getAllByRole('combobox', { name: 'Toggle mode' })[1].parentElement!);
    expect(last(onUpdate).rowToggles).toEqual([
      { id: 'toggle_2', label: 'Existing', childId: 'lot', mode: 'shared' },
      { id: 'toggle_3', label: 'Toggle 3', childId: 'wafer', mode: 'waive' },
    ]);
    await userEvent.click(screen.getByRole('button', { name: 'Remove toggle 1' }));
    expect(last(onUpdate).rowToggles.map((t: { id: string }) => t.id)).toEqual(['toggle_3']);
  });
});

describe('GroupRulesEditor and GroupSumEditor without children', () => {
  it('renders for a group whose children are not set', () => {
    render(<GroupRulesEditor field={{ id: 'g', type: 'group', label: 'G' }} stepFields={[]} onUpdate={vi.fn()} />);
    expect(screen.getByRole('button', { name: 'Add row rule' })).toBeDisabled();
    expect(screen.getByRole('checkbox', { name: 'A column must add up to a field' })).toHaveAttribute('aria-disabled', 'true');
  });
});

describe('GroupRowRuleEditor details', () => {
  const files: FormField = {
    id: 'g',
    type: 'group',
    label: 'G',
    children: [
      { id: 'doc', type: 'file', label: 'Document' },
      { id: 'scan', type: 'file', label: 'Scan' },
    ],
    validation: { rows: [{ aggregate: { kind: 'anyRow', child: 'doc' }, operator: 'eq' } as any] },
  };

  it('falls back to "eq" for a column without operators and shows an absent value as empty', async () => {
    const onUpdate = vi.fn();
    render(<GroupRulesEditor field={files} stepFields={[]} onUpdate={onUpdate} />);
    expect(screen.getByRole('textbox', { name: 'Value' })).toHaveValue('');
    await choose('Column', 'Scan');
    expect(last(onUpdate).validation.rows[0]).toEqual({ aggregate: { kind: 'anyRow', child: 'scan' }, operator: 'eq', value: '' });
  });

  it('shows an absent value of an options column as no choice', () => {
    const field: FormField = {
      id: 'g',
      type: 'group',
      label: 'G',
      children: [{ id: 'grade', type: 'select', label: 'Grade', options: [{ value: 'a', label: 'Grade A' }] }],
      validation: { rows: [{ aggregate: { kind: 'anyRow', child: 'grade' }, operator: 'eq' } as any] },
    };
    render(<GroupRulesEditor field={field} stepFields={[]} onUpdate={vi.fn()} />);
    expect(screen.getByRole('combobox', { name: 'Value' })).toHaveTextContent('Choose a value');
  });
});

describe('ConditionAggregateFields details', () => {
  const group = (children?: AvailableField['children']): AvailableField => ({
    stepId: 's1',
    stepTitle: 'S',
    fieldId: 'rows',
    fieldLabel: 'Rows',
    fieldType: 'group',
    ...(children ? { children } : {}),
  });
  const cond = (over: Partial<GroupCondition> = {}): GroupCondition => ({
    field: 's1.rows',
    aggregate: { kind: 'anyRow', child: 'lot' },
    operator: 'contains',
    value: '',
    ...over,
  });
  const lot = [
    { id: 'lot', label: 'Lot', fieldType: 'text' as const },
    { id: 'qty', label: 'Qty', fieldType: 'number' as const },
  ];

  it('works for a group without children: no column, all operators, plain value input', async () => {
    const onUpdate = vi.fn();
    render(<ConditionAggregateFields condition={cond()} group={group()} onUpdate={onUpdate} />);
    expect(screen.getByRole('combobox', { name: 'Column' })).toHaveTextContent('Choose a column');
    await choose('Rule', 'Sum of column');
    expect(last(onUpdate)).toEqual(cond({ aggregate: { kind: 'sumOf', child: '' }, operator: 'eq', value: '' }));
    await userEvent.type(screen.getByRole('textbox', { name: 'Value' }), 'x');
    expect(last(onUpdate).value).toBe('x');
  });

  it('uses the first column for an unknown child, and changes column and operator', async () => {
    const onUpdate = vi.fn();
    render(<ConditionAggregateFields condition={cond({ aggregate: { kind: 'anyRow', child: 'gone' } })} group={group(lot)} onUpdate={onUpdate} />);
    expect(screen.getByRole('combobox', { name: 'Column' })).toHaveTextContent('Lot');
    await choose('Column', 'Qty');
    expect(last(onUpdate).aggregate).toEqual({ kind: 'anyRow', child: 'qty' });
    await choose('Condition', 'is not equal to');
    expect(last(onUpdate).operator).toBe('neq');
  });

  it('keeps a sum operator when switching a sum condition to any row', async () => {
    const onUpdate = vi.fn();
    render(<ConditionAggregateFields condition={cond({ aggregate: { kind: 'sumOf', child: 'qty' }, operator: 'gt' })} group={group(lot)} onUpdate={onUpdate} />);
    await choose('Rule', 'Every row matches');
    expect(last(onUpdate)).toMatchObject({ aggregate: { kind: 'allRows', child: 'qty' }, operator: 'gt' });
  });
});

describe('getAvailableFields for groups', () => {
  it('lists a group with its non-group children, and a group without children', () => {
    const steps: FormStep[] = [
      {
        id: 's1',
        title: 'S',
        fields: [
          {
            id: 'rows',
            type: 'group',
            label: 'Rows',
            children: [
              { id: 'lot', type: 'text', label: 'Lot' },
              { id: 'inner', type: 'group', label: 'Inner' },
            ],
          },
          { id: 'bare', type: 'group', label: 'Bare' },
        ],
      },
      { id: 's2', title: 'T', fields: [] },
    ];
    const fields = getAvailableFields(steps, 's2');
    expect(fields.map((f) => [f.fieldId, f.children?.map((c) => c.id)])).toEqual([
      ['rows', ['lot']],
      ['bare', []],
    ]);
  });
});

describe('ConditionRow picking a group without columns', () => {
  it('starts the group condition with no column', async () => {
    const onUpdate = vi.fn();
    render(
      <ConditionRow
        index={0}
        condition={{ field: 's1.other', operator: 'eq', value: '' }}
        availableFields={[
          { stepId: 's1', stepTitle: 'W', fieldId: 'other', fieldLabel: 'Other', fieldType: 'text' },
          { stepId: 's1', stepTitle: 'W', fieldId: 'rows', fieldLabel: 'Empty rows', fieldType: 'group', children: [] },
        ]}
        onUpdate={onUpdate}
        onDelete={vi.fn()}
      />
    );
    await choose('Field', /Empty rows/);
    expect(last(onUpdate)).toEqual({ field: 's1.rows', aggregate: { kind: 'anyRow', child: '' }, operator: 'eq', value: '' });
  });
});
