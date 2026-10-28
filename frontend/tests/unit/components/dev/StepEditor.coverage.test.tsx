import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StepEditor } from '@/components/dev/StepEditor';

type FieldProps = {
  field: { id: string };
  fieldNumber: number;
  totalFields: number;
  takenIds: string[];
  onUpdate: (f: unknown) => void;
  onDelete: () => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
};

const fieldProps: FieldProps[] = [];
const conditionalProps: Array<{ allSteps: unknown[]; currentStepId: string; onUpdate: (c: unknown) => void }> = [];

vi.mock('@/components/dev/FieldEditor', () => ({
  FieldEditor: (props: FieldProps) => {
    fieldProps.push(props);
    return <div data-testid="field">Field {props.fieldNumber}</div>;
  },
}));

vi.mock('@/components/dev/ConditionalLogicEditor', () => ({
  ConditionalLogicEditor: (props: { allSteps: unknown[]; currentStepId: string; onUpdate: (c: unknown) => void }) => {
    conditionalProps.push(props);
    return <div>conditions</div>;
  },
}));

const f = (id: string) => ({ id, type: 'text', label: id, required: false });

function baseStep(fields: unknown[] = []) {
  return { id: 'step-2', title: 'Second', description: '', fields, showIf: [] } as never;
}

describe('StepEditor (coverage)', () => {
  beforeEach(() => {
    fieldProps.length = 0;
    conditionalProps.length = 0;
  });

  it('edits title and description through onUpdate', async () => {
    const user = userEvent.setup();
    const onUpdate = vi.fn();
    render(
      <StepEditor
        step={baseStep()}
        stepNumber={1}
        totalSteps={1}
        allSteps={[baseStep()]}
        onUpdate={onUpdate}
        onDelete={vi.fn()}
        onMoveUp={vi.fn()}
        onMoveDown={vi.fn()}
      />
    );
    await user.type(screen.getByLabelText(/^Step title/), '!');
    expect(onUpdate).toHaveBeenLastCalledWith(expect.objectContaining({ title: 'Second!' }));
    await user.type(screen.getByLabelText('Description'), 'x');
    expect(onUpdate).toHaveBeenLastCalledWith(expect.objectContaining({ description: 'x' }));
  });

  it('collapses and expands its body with the toggle button', async () => {
    const user = userEvent.setup();
    render(
      <StepEditor
        step={baseStep()}
        stepNumber={1}
        totalSteps={1}
        allSteps={[]}
        onUpdate={vi.fn()}
        onDelete={vi.fn()}
        onMoveUp={vi.fn()}
        onMoveDown={vi.fn()}
      />
    );
    expect(screen.getByLabelText(/^Step title/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Collapse step 1' }));
    expect(screen.queryByLabelText(/^Step title/)).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Expand step 1' }));
    expect(screen.getByLabelText(/^Step title/)).toBeInTheDocument();
  });

  it('disables move-up on the first step and move-down on the last, and delete when alone', async () => {
    const user = userEvent.setup();
    const onMoveUp = vi.fn();
    const onMoveDown = vi.fn();
    const onDelete = vi.fn();
    const { rerender } = render(
      <StepEditor
        step={baseStep()}
        stepNumber={1}
        totalSteps={1}
        allSteps={[]}
        onUpdate={vi.fn()}
        onDelete={onDelete}
        onMoveUp={onMoveUp}
        onMoveDown={onMoveDown}
      />
    );
    expect(screen.getByRole('button', { name: 'Move step up' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Move step down' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Delete' })).toBeDisabled();

    rerender(
      <StepEditor
        step={baseStep()}
        stepNumber={2}
        totalSteps={2}
        allSteps={[]}
        onUpdate={vi.fn()}
        onDelete={onDelete}
        onMoveUp={onMoveUp}
        onMoveDown={onMoveDown}
      />
    );
    expect(screen.getByRole('button', { name: 'Move step up' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Move step down' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Delete' })).toBeEnabled();
    await user.click(screen.getByRole('button', { name: 'Move step up' }));
    await user.click(screen.getByRole('button', { name: 'Delete' }));
    expect(onMoveUp).toHaveBeenCalledTimes(1);
    expect(onDelete).toHaveBeenCalledTimes(1);
  });

  it('shows step conditions only after the first step and limits them to earlier steps', () => {
    const earlier = [baseStep(), baseStep()];
    const { unmount } = render(
      <StepEditor
        step={baseStep()}
        stepNumber={1}
        totalSteps={3}
        allSteps={[baseStep(), baseStep(), baseStep()]}
        onUpdate={vi.fn()}
        onDelete={vi.fn()}
        onMoveUp={vi.fn()}
        onMoveDown={vi.fn()}
      />
    );
    expect(screen.queryByText('conditions')).toBeNull();
    unmount();

    render(
      <StepEditor
        step={baseStep()}
        stepNumber={3}
        totalSteps={3}
        allSteps={[...earlier, baseStep()]}
        onUpdate={vi.fn()}
        onDelete={vi.fn()}
        onMoveUp={vi.fn()}
        onMoveDown={vi.fn()}
      />
    );
    expect(screen.getByText('conditions')).toBeInTheDocument();
    expect(conditionalProps[conditionalProps.length - 1].allSteps).toHaveLength(2);
    expect(conditionalProps[conditionalProps.length - 1].currentStepId).toBe('step-2');
  });

  it('writes condition changes back into the step', () => {
    const onUpdate = vi.fn();
    render(
      <StepEditor
        step={baseStep()}
        stepNumber={2}
        totalSteps={2}
        allSteps={[baseStep(), baseStep()]}
        onUpdate={onUpdate}
        onDelete={vi.fn()}
        onMoveUp={vi.fn()}
        onMoveDown={vi.fn()}
      />
    );
    conditionalProps[conditionalProps.length - 1].onUpdate([{ field: 'a' }]);
    expect(onUpdate).toHaveBeenCalledWith(expect.objectContaining({ showIf: [{ field: 'a' }] }));
  });

  it('adds a field using the form-wide context', async () => {
    const user = userEvent.setup();
    const onUpdate = vi.fn();
    render(
      <StepEditor
        step={baseStep([f('existing')])}
        stepNumber={1}
        totalSteps={1}
        allSteps={[baseStep([f('existing')])]}
        onUpdate={onUpdate}
        onDelete={vi.fn()}
        onMoveUp={vi.fn()}
        onMoveDown={vi.fn()}
      />
    );
    await user.click(screen.getByRole('button', { name: 'Add field' }));
    const updated = onUpdate.mock.calls[0][0];
    expect(updated.fields).toHaveLength(2);
    expect(updated.fields[1]).toHaveProperty('id');
  });

  it('shows an empty state when there are no fields', () => {
    render(
      <StepEditor
        step={baseStep()}
        stepNumber={1}
        totalSteps={1}
        allSteps={[]}
        onUpdate={vi.fn()}
        onDelete={vi.fn()}
        onMoveUp={vi.fn()}
        onMoveDown={vi.fn()}
      />
    );
    expect(screen.getByText(/No fields yet/)).toBeInTheDocument();
  });

  it('wires field edits, deletes and moves, and excludes a field own id from takenIds', () => {
    const onUpdate = vi.fn();
    const step = baseStep([f('a'), f('b'), f('c')]);
    render(
      <StepEditor
        step={step}
        stepNumber={1}
        totalSteps={1}
        allSteps={[{ ...(step as object), fields: [f('a'), f('b'), f('c'), f('dup')] } as never]}
        onUpdate={onUpdate}
        onDelete={vi.fn()}
        onMoveUp={vi.fn()}
        onMoveDown={vi.fn()}
      />
    );
    expect(fieldProps).toHaveLength(3);
    const b = fieldProps[1];
    expect(b.takenIds).not.toContain('b');
    expect(b.takenIds).toEqual(expect.arrayContaining(['a', 'c', 'dup']));
    expect(b.fieldNumber).toBe(2);
    expect(b.totalFields).toBe(3);

    fieldProps[1].onUpdate({ id: 'b', label: 'changed' });
    expect(onUpdate.mock.calls[0][0].fields[1]).toEqual({ id: 'b', label: 'changed' });

    fieldProps[1].onDelete();
    expect(onUpdate.mock.calls[1][0].fields.map((x: { id: string }) => x.id)).toEqual(['a', 'c']);

    fieldProps[2].onMoveUp();
    expect(onUpdate.mock.calls[2][0].fields.map((x: { id: string }) => x.id)).toEqual(['a', 'c', 'b']);

    fieldProps[0].onMoveUp();
    expect(onUpdate).toHaveBeenCalledTimes(3);

    fieldProps[2].onMoveDown();
    expect(onUpdate).toHaveBeenCalledTimes(3);

    fieldProps[0].onMoveDown();
    expect(onUpdate.mock.calls[3][0].fields.map((x: { id: string }) => x.id)).toEqual(['b', 'a', 'c']);
  });
});
