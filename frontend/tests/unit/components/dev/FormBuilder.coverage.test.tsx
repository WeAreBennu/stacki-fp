import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { FormBuilder } from '@/components/dev/FormBuilder';

type StepProps = {
  step: { id: string; title: string };
  stepNumber: number;
  totalSteps: number;
  onUpdate: (s: unknown) => void;
  onDelete: () => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
};

const stepProps: StepProps[] = [];
const previewProps: unknown[] = [];
const metadataProps: unknown[] = [];

vi.mock('@/components/dev/StepEditor', () => ({
  StepEditor: (props: StepProps) => {
    stepProps.push(props);
    return <div data-testid="step">Step {props.stepNumber}</div>;
  },
}));

vi.mock('@/components/dev/FormPreview', () => ({
  FormPreview: (props: unknown) => {
    previewProps.push(props);
    return <div>preview</div>;
  },
}));

vi.mock('@/components/dev/FormMetadata', () => ({
  FormMetadata: (props: unknown) => {
    metadataProps.push(props);
    return <div>metadata</div>;
  },
}));

const useFormBuilderMock = vi.fn();
vi.mock('@/components/dev/useFormBuilder', () => ({
  useFormBuilder: (...args: unknown[]) => useFormBuilderMock(...args),
}));

function state(overrides: Record<string, unknown> = {}) {
  return {
    name: 'Intake',
    description: 'About',
    steps: [
      { id: 's1', title: 'Step 1', description: '', fields: [] },
      { id: 's2', title: 'Step 2', description: '', fields: [] },
    ],
    saving: false,
    error: null,
    success: false,
    setName: vi.fn(),
    setDescription: vi.fn(),
    setSteps: vi.fn(),
    setError: vi.fn(),
    saveForm: vi.fn(),
    ...overrides,
  };
}

describe('FormBuilder (coverage)', () => {
  beforeEach(() => {
    stepProps.length = 0;
    previewProps.length = 0;
    metadataProps.length = 0;
    useFormBuilderMock.mockReset();
  });

  it('shows the edit title and passes the form id to the hook when editing', () => {
    useFormBuilderMock.mockReturnValue(state());
    render(<FormBuilder formId="abc" />);
    expect(useFormBuilderMock).toHaveBeenCalledWith('abc', 'form');
    expect(screen.getByRole('heading', { name: 'Edit Form' })).toBeInTheDocument();
    expect(screen.getAllByTestId('step')).toHaveLength(2);
  });

  it('shows the create title without a form id and surfaces success and error messages', () => {
    useFormBuilderMock.mockReturnValue(state({ success: true, error: 'Name is required' }));
    render(<FormBuilder />);
    expect(useFormBuilderMock).toHaveBeenCalledWith(undefined, 'form');
    expect(screen.getByRole('heading', { name: 'Create New Form' })).toBeInTheDocument();
    expect(screen.getByText('Form saved successfully!')).toBeInTheDocument();
    expect(screen.getByText('Name is required')).toBeInTheDocument();
  });

  it('feeds metadata and a live preview schema built from the current state', () => {
    useFormBuilderMock.mockReturnValue(state());
    render(<FormBuilder />);
    const meta = metadataProps[metadataProps.length - 1] as { name: string; description: string };
    expect(meta.name).toBe('Intake');
    expect(meta.description).toBe('About');
    const preview = previewProps[previewProps.length - 1] as { schema: Record<string, unknown> };
    expect(preview.schema).toMatchObject({ id: 'preview', slug: 'preview', name: 'Intake', version: 1 });
  });

  it('uses the form id as the preview id when editing', () => {
    useFormBuilderMock.mockReturnValue(state());
    render(<FormBuilder formId="xyz" />);
    const preview = previewProps[previewProps.length - 1] as { schema: Record<string, unknown> };
    expect(preview.schema.id).toBe('xyz');
  });

  it('adds a numbered step at the end', async () => {
    const user = userEvent.setup();
    const s = state();
    useFormBuilderMock.mockReturnValue(s);
    render(<FormBuilder />);
    await user.click(screen.getByRole('button', { name: 'Add Step' }));
    const next = (s.setSteps as ReturnType<typeof vi.fn>).mock.calls[0][0];
    expect(next).toHaveLength(3);
    expect(next[2]).toMatchObject({ title: 'Step 3', description: '', fields: [] });
    expect(next[2].id).toEqual(expect.any(String));
  });

  it('updates one step in place', () => {
    const s = state();
    useFormBuilderMock.mockReturnValue(s);
    render(<FormBuilder />);
    const second = stepProps[1];
    second.onUpdate({ id: 's2', title: 'Renamed' });
    const next = (s.setSteps as ReturnType<typeof vi.fn>).mock.calls[0][0];
    expect(next[1]).toEqual({ id: 's2', title: 'Renamed' });
    expect(next[0].id).toBe('s1');
  });

  it('deletes a step, but refuses to delete the last one', () => {
    const s = state();
    useFormBuilderMock.mockReturnValue(s);
    render(<FormBuilder />);
    stepProps[0].onDelete();
    const remaining = (s.setSteps as ReturnType<typeof vi.fn>).mock.calls[0][0];
    expect(remaining.map((x: { id: string }) => x.id)).toEqual(['s2']);

    const single = state({ steps: [{ id: 'only', title: 'Only', description: '', fields: [] }] });
    useFormBuilderMock.mockReturnValue(single);
    stepProps.length = 0;
    render(<FormBuilder />);
    stepProps[stepProps.length - 1].onDelete();
    expect(single.setError).toHaveBeenCalledWith('Cannot delete the last step');
    expect(single.setSteps).not.toHaveBeenCalled();
  });

  it('moves steps up and down and ignores moves past either end', () => {
    const s = state();
    useFormBuilderMock.mockReturnValue(s);
    render(<FormBuilder />);
    stepProps[1].onMoveUp();
    let next = (s.setSteps as ReturnType<typeof vi.fn>).mock.calls[0][0];
    expect(next.map((x: { id: string }) => x.id)).toEqual(['s2', 's1']);

    stepProps[0].onMoveUp();
    expect(s.setSteps).toHaveBeenCalledTimes(1);

    stepProps[1].onMoveDown();
    expect(s.setSteps).toHaveBeenCalledTimes(1);

    stepProps[0].onMoveDown();
    next = (s.setSteps as ReturnType<typeof vi.fn>).mock.calls[1][0];
    expect(next.map((x: { id: string }) => x.id)).toEqual(['s2', 's1']);
  });

  it('cancel goes back in history and save calls the hook', async () => {
    const user = userEvent.setup();
    const s = state();
    useFormBuilderMock.mockReturnValue(s);
    const back = vi.spyOn(window.history, 'back').mockImplementation(() => {});
    render(<FormBuilder />);
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(back).toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: 'Save Form' }));
    expect(s.saveForm).toHaveBeenCalled();
    back.mockRestore();
  });
});
