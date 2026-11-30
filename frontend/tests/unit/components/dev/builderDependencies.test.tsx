// #123: "used by", blocked deletes, switching off, the reference check on
// save, and stable field ids.
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, renderHook, screen, act, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { axe } from 'vitest-axe';
import { FieldEditor } from '@/components/dev/FieldEditor';
import { StepEditor } from '@/components/dev/StepEditor';
import { useFormBuilder } from '@/components/dev/useFormBuilder';
import type { FieldReference } from '@/lib/forms/fieldReferences';
import type { FormField, FormStep } from '@/lib/forms/types';

vi.mock('@/lib/db/supabase', () => ({
  supabase: { auth: { getSession: vi.fn().mockResolvedValue({ data: { session: { access_token: 't' } } }) } },
}));
vi.mock('@/lib/db/authFetch', () => ({ authFetch: vi.fn() }));
import { authFetch } from '@/lib/db/authFetch';
global.fetch = vi.fn();

const pad: FormField = { id: 'pad', type: 'number', label: 'Pad opening' };
const die: FormStep = {
  id: 'die', title: 'Die',
  fields: [pad, { id: 'thick', type: 'number', label: 'Thickness', showIf: [{ field: 'die.pad', operator: 'gt', value: 0 }] }],
};
const bond: FormStep = {
  id: 'bond', title: 'Bonding', showIf: [{ field: 'die.thick', operator: 'gt', value: 0 }],
  fields: [{ id: 'wire', type: 'number', label: 'Wire' }],
};
const steps = [die, bond];

const editorProps = (over: Partial<Parameters<typeof FieldEditor>[0]> = {}) => ({
  field: pad, fieldNumber: 1, totalFields: 2, allSteps: steps, takenIds: [], currentStepId: 'die',
  onUpdate: vi.fn(), onDelete: vi.fn(), onMoveUp: vi.fn(), onMoveDown: vi.fn(), ...over,
});

beforeEach(() => vi.clearAllMocks());

describe('FieldEditor used by and delete', () => {
  const usage: FieldReference = { kind: 'condition', by: 'Field "Thickness"', stepId: 'die', fieldId: 'thick', ref: 'die.pad' };

  it('lists what reads the field and refuses to delete it', async () => {
    const user = userEvent.setup();
    const props = editorProps({ usedBy: [usage] });
    const { container } = render(<FieldEditor {...props} />);
    expect(screen.getByText('Used by')).toBeInTheDocument();
    expect(screen.getByText('Field "Thickness" (condition)')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Delete' }));
    expect(props.onDelete).not.toHaveBeenCalled();
    expect(screen.getByRole('alert')).toHaveTextContent('This field cannot be deleted while it is used');
    expect((await axe(container)).violations).toEqual([]);
  });

  it('deletes a field nothing reads, and switches a field off and on', async () => {
    const user = userEvent.setup();
    const props = editorProps();
    const { rerender } = render(<FieldEditor {...props} />);
    expect(screen.getByText('Not used by other fields.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Delete' }));
    expect(props.onDelete).toHaveBeenCalled();
    await user.click(screen.getByRole('checkbox', { name: 'Switched off' }));
    expect(props.onUpdate).toHaveBeenLastCalledWith({ ...pad, disabled: true });
    rerender(<FieldEditor {...props} field={{ ...pad, disabled: true }} />);
    await user.click(screen.getByRole('checkbox', { name: 'Switched off' }));
    expect(props.onUpdate).toHaveBeenLastCalledWith(pad);
  });

  it('shows neither for a group child', () => {
    render(<FieldEditor {...editorProps({ nested: true })} />);
    expect(screen.queryByText(/used by/i)).not.toBeInTheDocument();
    expect(screen.queryByRole('checkbox', { name: 'Switched off' })).not.toBeInTheDocument();
  });
});

describe('StepEditor dependencies', () => {
  const stepProps = (step: FormStep, over: Partial<Parameters<typeof StepEditor>[0]> = {}) => ({
    step, stepNumber: 1, totalSteps: 2, allSteps: steps,
    onUpdate: vi.fn(), onDelete: vi.fn(), onMoveUp: vi.fn(), onMoveDown: vi.fn(), ...over,
  });

  it('passes each field its usages and refuses to delete a step another step reads', async () => {
    const user = userEvent.setup();
    const props = stepProps(die);
    render(<StepEditor {...props} />);
    expect(screen.getByText('Field "Thickness" (condition)')).toBeInTheDocument();
    await user.click(screen.getAllByRole('button', { name: 'Delete' })[0]);
    expect(props.onDelete).not.toHaveBeenCalled();
    expect(screen.getByRole('alert')).toHaveTextContent('This step cannot be deleted while it is used');
    expect(screen.getByRole('alert')).toHaveTextContent('Step "Bonding"');
  });

  it('refuses to delete a step the build sheet flow reads, and deletes an unused one', async () => {
    const user = userEvent.setup();
    const flow: FieldReference = {
      kind: 'flow', by: 'The build sheet flow (other sections read it)', stepId: 'bond', fieldId: 'wire', ref: 'bond.wire',
    };
    const read = stepProps(bond, { flowUsages: (s, f) => (s === 'bond' && f === 'wire' ? [flow] : []) });
    const { unmount } = render(<StepEditor {...read} />);
    await user.click(screen.getAllByRole('button', { name: 'Delete' })[0]);
    expect(read.onDelete).not.toHaveBeenCalled();
    unmount();
    const free = stepProps(bond);
    render(<StepEditor {...free} />);
    await user.click(screen.getAllByRole('button', { name: 'Delete' })[0]);
    expect(free.onDelete).toHaveBeenCalled();
  });

  it('switches a step off', async () => {
    const user = userEvent.setup();
    const props = stepProps(bond);
    render(<StepEditor {...props} />);
    await user.click(screen.getAllByRole('checkbox', { name: 'Switched off' })[0]);
    expect(props.onUpdate).toHaveBeenLastCalledWith({ ...bond, disabled: true });
  });
});

describe('useFormBuilder save checks', () => {
  const schema = (over: Record<string, unknown>) => ({
    id: 'm1', slug: 'wire-bond', kind: 'module', name: 'Wire bond', version: 1,
    created_at: '', updated_at: '', created_by: '', steps, ...over,
  });
  const load = async (over: Record<string, unknown> = {}) => {
    vi.mocked(authFetch).mockResolvedValue({ ok: true, json: async () => schema(over) } as any);
    const hook = renderHook(() => useFormBuilder('m1'));
    await waitFor(() => expect(hook.result.current.name).toBe('Wire bond'));
    return hook.result;
  };

  it('refuses a save with broken references and lists them, with no request', async () => {
    const result = await load({ steps: [{ ...die, fields: [die.fields[1]] }, bond] });
    await act(async () => { await result.current.saveForm(); });
    expect(global.fetch).not.toHaveBeenCalled();
    expect(result.current.error).toBe('Broken references: Field "Thickness" (condition) reads die.pad');
  });

  it('reports flow usages for a module field the flow reads, and none for a plain form', async () => {
    const module = await load({
      slug: 'bga-assembly-type', steps: [{ id: 'assembly', title: 'A', fields: [{ id: 'assembly_type', type: 'checkbox', label: 'A' }] }],
    });
    await waitFor(() => expect(module.current.flowUsages('assembly', 'assembly_type').map((u) => u.kind)).toEqual(['flow']));
    expect(module.current.flowUsages('assembly', 'other')).toEqual([]);
    const form = await load({ kind: 'form' });
    expect(form.current.flowUsages('assembly', 'assembly_type')).toEqual([]);
  });

  it('keeps saved field ids when a label changes (stable ids)', async () => {
    vi.mocked(global.fetch).mockResolvedValue({ ok: true, json: async () => ({}) } as any);
    const result = await load({ kind: 'form' });
    act(() => result.current.setSteps([{ ...die, fields: [{ ...pad, label: 'Bond pad opening' }, die.fields[1]] }, bond]));
    await act(async () => { await result.current.saveForm(); });
    const body = JSON.parse((vi.mocked(global.fetch).mock.calls[0] as any[])[1].body);
    expect(body.steps[0].fields.map((f: FormField) => f.id)).toEqual(['pad', 'thick']);
  });
});
