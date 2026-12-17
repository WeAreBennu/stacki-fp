import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { axe } from 'vitest-axe';
import { RuleFieldsEditor } from '@/components/dev/RuleFieldsEditor';
import { RuleOperandTest } from '@/components/dev/RuleOperandTest';
import { createEmptyRule, targetRefOf } from '@/components/dev/ruleEditorOptions';
import type { RuleFieldOption } from '@/lib/forms/ruleFieldCatalog';
import type { FieldRule } from '@/lib/forms/ruleTypes';
import type { FormStep } from '@/lib/forms/types';

const step: FormStep = {
  id: 'pkg',
  title: 'Package',
  fields: [
    { id: 'height', type: 'unit', label: 'Package height', units: [{ value: 'um', label: 'um' }, { value: 'mm', label: 'mm' }] },
    { id: 'width', type: 'unit', label: 'Package width' },
    { id: 'code', type: 'text', label: 'Package code' },
  ],
};

const catalog: RuleFieldOption[] = [
  { ref: 'pkg.height', label: 'This form / Package / Package height', type: 'unit', units: ['um', 'mm'], localFieldId: 'height' },
  { ref: 'pkg.width', label: 'This form / Package / Package width', type: 'unit', localFieldId: 'width' },
  { ref: 'pkg.code', label: 'This form / Package / Package code', type: 'text', localFieldId: 'code' },
  { ref: 'build.dieInfo.die.die_thickness', label: 'Die info / Die / Die thickness', type: 'unit', units: ['um', 'mil', 'mm'] },
];

describe('ruleEditorOptions helpers', () => {
  it('falls back to sourceRef when catalog has no other field', () => {
    const rule = createEmptyRule(step, [catalog[0]]);
    expect(rule.right).toEqual({ ref: 'pkg.height' });
  });

  it('picks a unique rule id when the step already has rules', () => {
    const existing: FieldRule = { id: 'rule', field: 'height', operator: 'eq', right: { ref: 'pkg.width' }, severity: 'warning', message: 'm' };
    const next = createEmptyRule({ ...step, rules: [existing] }, catalog);
    expect(next.id).toBe('rule_2');
  });

  it('returns empty string for targetRefOf when right is a constant', () => {
    const rule: FieldRule = { id: 'c', field: 'height', operator: 'eq', right: { value: 1 }, severity: 'error', message: 'x' };
    expect(targetRefOf(rule)).toBe('');
  });
});

describe('RuleFieldsEditor', () => {
  it('updates source, operator, target, and anchor cleanly', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const rule: FieldRule = {
      id: 'r1',
      field: 'height',
      left: { ref: 'build.dieInfo.die.die_thickness' },
      operator: 'lte',
      right: { ref: 'pkg.height' },
      severity: 'error',
      message: 'Too thick',
    };

    const { rerender, container } = render(
      <RuleFieldsEditor idBase="r1" step={step} rule={rule} catalog={catalog} onChange={onChange} />,
    );
    expect((await axe(container)).violations).toEqual([]);

    // Change target to another local field while source is cross-sheet -> updates anchor too
    await user.click(screen.getByRole('combobox', { name: 'Target field' }));
    await user.click(await screen.findByRole('option', { name: 'This form / Package / Package width' }));
    expect(onChange).toHaveBeenLastCalledWith({ right: { ref: 'pkg.width' }, field: 'width' });

    // Change source to a local field -> sets field and drops left
    await user.click(screen.getByRole('combobox', { name: 'Source field' }));
    await user.click(await screen.findByRole('option', { name: 'This form / Package / Package width' }));
    expect(onChange).toHaveBeenLastCalledWith({ field: 'width', left: undefined });

    // Change operator
    await user.click(screen.getByRole('combobox', { name: 'Operator' }));
    await user.click(await screen.findByRole('option', { name: '< (less than)' }));
    expect(onChange).toHaveBeenLastCalledWith({ operator: 'lt' });

    // With implicit local source: change anchor to a different field -> preserves source in left
    rerender(
      <RuleFieldsEditor
        idBase="r1"
        step={step}
        rule={{ ...rule, field: 'height', left: undefined }}
        catalog={catalog}
        onChange={onChange}
      />,
    );
    await user.click(screen.getByRole('combobox', { name: 'Show message on' }));
    await user.click(await screen.findByRole('option', { name: 'Package width' }));
    expect(onChange).toHaveBeenLastCalledWith({ field: 'width', left: { ref: 'pkg.height' } });

    // Change target while source is implicit local -> does not overwrite anchor
    await user.click(screen.getByRole('combobox', { name: 'Target field' }));
    await user.click(await screen.findByRole('option', { name: 'Die info / Die / Die thickness' }));
    expect(onChange).toHaveBeenLastCalledWith({ right: { ref: 'build.dieInfo.die.die_thickness' } });

    // Change source to cross-sheet field
    await user.click(screen.getByRole('combobox', { name: 'Source field' }));
    await user.click(await screen.findByRole('option', { name: 'Die info / Die / Die thickness' }));
    expect(onChange).toHaveBeenLastCalledWith({ left: { ref: 'build.dieInfo.die.die_thickness' } });

    // Change anchor back to match explicit left -> clears left
    rerender(
      <RuleFieldsEditor
        idBase="r1"
        step={step}
        rule={{ ...rule, field: 'width', left: { ref: 'pkg.height' } }}
        catalog={catalog}
        onChange={onChange}
      />,
    );
    await user.click(screen.getByRole('combobox', { name: 'Show message on' }));
    await user.click(await screen.findByRole('option', { name: 'Package height' }));
    expect(onChange).toHaveBeenLastCalledWith({ field: 'height', left: undefined });
  });

  it('keeps an unknown ref visible in the options', () => {
    const rule: FieldRule = {
      id: 'r2',
      field: 'height',
      left: { ref: 'legacy.step.x' },
      operator: 'eq',
      right: { ref: 'legacy.step.y' },
      severity: 'warning',
      message: 'Check',
    };
    render(<RuleFieldsEditor idBase="r2" step={step} rule={rule} catalog={catalog} onChange={vi.fn()} />);
    expect(screen.getByRole('combobox', { name: 'Source field' })).toHaveTextContent('legacy.step.x');
    expect(screen.getByRole('combobox', { name: 'Target field' })).toHaveTextContent('legacy.step.y');
  });
});

describe('RuleOperandTest', () => {
  it('tests unit fields with conversion and displays status/alert feedback', async () => {
    const user = userEvent.setup();
    const rule: FieldRule = {
      id: 't1',
      field: 'height',
      left: { ref: 'build.dieInfo.die.die_thickness' },
      operator: 'lte',
      right: { ref: 'pkg.width' },
      severity: 'error',
      message: 'Die is too thick',
    };

    const { rerender, container } = render(
      <RuleOperandTest idBase="t1" stepId="pkg" rule={rule} catalog={catalog} />,
    );

    // Incomplete input
    await user.click(screen.getByRole('button', { name: 'Run test' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Enter both sample values');

    // Pass with unit conversion: 500 um <= 1 mm
    await user.type(screen.getByLabelText('Sample source value'), '500');
    await user.type(screen.getByLabelText('Sample target value'), '1');
    await user.click(screen.getByRole('combobox', { name: 'Target unit' }));
    await user.click(await screen.findByRole('option', { name: 'mm' }));
    expect(screen.getByRole('status')).toHaveTextContent('Rule passes');

    // Fail with error severity: 2 mm > 1 mm
    await user.clear(screen.getByLabelText('Sample source value'));
    await user.type(screen.getByLabelText('Sample source value'), '2');
    await user.click(screen.getByRole('combobox', { name: 'Source unit' }));
    await user.click(await screen.findByRole('option', { name: 'mm' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Die is too thick');

    // Fail with warning severity (caution alert)
    rerender(<RuleOperandTest idBase="t1" stepId="pkg" rule={{ ...rule, severity: 'warning' }} catalog={catalog} />);
    expect(screen.getByRole('alert')).toHaveTextContent('Die is too thick');

    expect((await axe(container)).violations).toEqual([]);
  });

  it('tests non-unit fields without unit selectors and reports invalid input', async () => {
    const user = userEvent.setup();
    const rule: FieldRule = {
      id: 't2',
      field: 'code',
      operator: 'gt',
      right: { ref: 'pkg.code' },
      severity: 'review',
      message: 'Must be greater',
    };
    render(<RuleOperandTest idBase="t2" stepId="pkg" rule={rule} catalog={catalog} />);
    expect(screen.queryByRole('combobox', { name: 'Source unit' })).not.toBeInTheDocument();
    expect(screen.queryByRole('combobox', { name: 'Target unit' })).not.toBeInTheDocument();
    await user.type(screen.getByLabelText('Sample source value'), 'abc');
    await user.type(screen.getByLabelText('Sample target value'), '10');
    await user.click(screen.getByRole('button', { name: 'Run test' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Enter a valid number');
  });
});
