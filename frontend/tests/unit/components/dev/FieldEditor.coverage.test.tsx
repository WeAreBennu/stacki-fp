import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { FieldEditor } from '@/components/dev/FieldEditor';

const basicProps: unknown[] = [];
const validationProps: unknown[] = [];
const optionsProps: unknown[] = [];
const formulaProps: unknown[] = [];
const conditionalProps: Array<{ onUpdate: (c: unknown) => void; allSteps: unknown[]; currentStepId: string }> = [];

vi.mock('@/components/dev/FieldEditorBasic', () => ({
  FieldEditorBasic: (props: unknown) => {
    basicProps.push(props);
    return <div>basic section</div>;
  },
}));
vi.mock('@/components/dev/FieldEditorValidation', () => ({
  FieldEditorValidation: (props: unknown) => {
    validationProps.push(props);
    return <div>validation section</div>;
  },
}));
vi.mock('@/components/dev/FieldEditorOptions', async (importActual) => ({
  hasOptionsEditor: (await importActual<typeof import('@/components/dev/FieldEditorOptions')>()).hasOptionsEditor,
  FieldEditorOptions: (props: unknown) => {
    optionsProps.push(props);
    return <div>options section</div>;
  },
}));
vi.mock('@/components/dev/FormulaEditor', async (importActual) => ({
  hasFormulaEditor: (await importActual<typeof import('@/components/dev/FormulaEditor')>()).hasFormulaEditor,
  FormulaEditor: (props: unknown) => {
    formulaProps.push(props);
    return <div>formula section</div>;
  },
}));
vi.mock('@/components/dev/ConditionalLogicEditor', () => ({
  ConditionalLogicEditor: (props: { onUpdate: (c: unknown) => void; allSteps: unknown[]; currentStepId: string }) => {
    conditionalProps.push(props);
    return <div>conditional section</div>;
  },
}));

// A dropdown, so every section (options included) renders.
const field = { id: 'size', type: 'select', label: 'Size', showIf: [] } as never;

function renderEditor(overrides: Partial<Parameters<typeof FieldEditor>[0]> = {}) {
  const props = {
    field,
    fieldNumber: 2,
    totalFields: 3,
    allSteps: [{ id: 's1' }] as never,
    takenIds: ['other'],
    currentStepId: 's2',
    onUpdate: vi.fn(),
    onDelete: vi.fn(),
    onMoveUp: vi.fn(),
    onMoveDown: vi.fn(),
    ...overrides,
  };
  render(<FieldEditor {...props} />);
  return props;
}

describe('FieldEditor (coverage)', () => {
  it('shows the field number and renders every section', () => {
    renderEditor();
    expect(screen.getByText('Field 2')).toBeInTheDocument();
    expect(screen.getByText('basic section')).toBeInTheDocument();
    expect(screen.getByText('validation section')).toBeInTheDocument();
    expect(screen.getByText('options section')).toBeInTheDocument();
    expect(screen.getByText('conditional section')).toBeInTheDocument();
  });

  it('leaves out the options section for a type without options (QA-MAP:separators)', () => {
    renderEditor({ field: { id: 'email', type: 'text', label: 'Email', showIf: [] } as never });
    expect(screen.getByText('validation section')).toBeInTheDocument();
    expect(screen.queryByText('options section')).not.toBeInTheDocument();
    expect(screen.queryByText('formula section')).not.toBeInTheDocument();
  });

  it('shows the formula section only for top-level number and unit fields', () => {
    const props = renderEditor({ field: { id: 'total', type: 'number', label: 'Total', showIf: [] } as never });
    expect(screen.getByText('formula section')).toBeInTheDocument();
    const formula = formulaProps[formulaProps.length - 1] as { onUpdate: unknown; currentStepId: string };
    expect(formula.onUpdate).toBe(props.onUpdate);
    expect(formula.currentStepId).toBe('s2');
  });

  it('passes the field, taken ids and update handler to the basic section', () => {
    const props = renderEditor();
    const basic = basicProps[basicProps.length - 1] as { field: unknown; takenIds: string[]; onUpdate: unknown };
    expect(basic.field).toBe(field);
    expect(basic.takenIds).toEqual(['other']);
    expect(basic.onUpdate).toBe(props.onUpdate);
    const validation = validationProps[validationProps.length - 1] as { onUpdate: unknown };
    expect(validation.onUpdate).toBe(props.onUpdate);
    const options = optionsProps[optionsProps.length - 1] as { onUpdate: unknown };
    expect(options.onUpdate).toBe(props.onUpdate);
  });

  it('disables move up on the first field and move down on the last', () => {
    renderEditor({ fieldNumber: 1, totalFields: 2 });
    expect(screen.getByTitle('Move up')).toBeDisabled();
    expect(screen.getByTitle('Move down')).toBeEnabled();
  });

  it('disables move down on the last field', () => {
    renderEditor({ fieldNumber: 3, totalFields: 3 });
    expect(screen.getByTitle('Move down')).toBeDisabled();
    expect(screen.getByTitle('Move up')).toBeEnabled();
  });

  it('fires move and delete actions from the header buttons', async () => {
    const user = userEvent.setup();
    const props = renderEditor();
    await user.click(screen.getByTitle('Move up'));
    await user.click(screen.getByTitle('Move down'));
    await user.click(screen.getByTitle('Delete field'));
    expect(props.onMoveUp).toHaveBeenCalledTimes(1);
    expect(props.onMoveDown).toHaveBeenCalledTimes(1);
    expect(props.onDelete).toHaveBeenCalledTimes(1);
  });

  it('merges condition changes into the field as showIf', () => {
    const props = renderEditor();
    conditionalProps[conditionalProps.length - 1].onUpdate([{ field: 'x' }]);
    expect(props.onUpdate).toHaveBeenCalledWith(expect.objectContaining({ id: 'size', showIf: [{ field: 'x' }] }));
    const cond = conditionalProps[conditionalProps.length - 1];
    expect(cond.currentStepId).toBe('s2');
    expect(cond.allSteps).toHaveLength(1);
  });
});
