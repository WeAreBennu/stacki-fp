import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { FlowSection } from '@/components/flows/FlowSection';
import type { Section, StepData } from '@/lib/flows/types';
import type { FormStep } from '@/lib/forms/types';

const noteStep = (id: string): FormStep => ({
  id,
  title: `Step ${id}`,
  fields: [{ id: 'note', type: 'text' as const, label: 'Note', validation: { required: true } }],
});

const baseProps = {
  formId: 'build-sheet',
  data: {} as StepData,
  step: 0,
  onChange: vi.fn(),
  onStepChange: vi.fn(),
  onBack: vi.fn(),
  onDone: vi.fn(),
  isFirst: true,
  isLast: true,
  submitting: false,
};

const section = (over: Partial<Section> = {}): Section => ({
  path: 'start',
  title: 'Start',
  module: 'shared-start',
  steps: [noteStep('main')],
  scope: { start: {}, furnished: {}, waferPrep: null },
  ...over,
} as Section);

describe('FlowSection', () => {
  it('renders the build-prefixed heading', () => {
    render(<FlowSection {...baseProps} section={section({ build: { id: 'b1', name: 'Build 1' }, title: 'Bond' })} />);
    expect(screen.getByRole('heading', { name: 'Build 1: Bond' })).toBeInTheDocument();
  });

  it('shows the plain title when there is no build', () => {
    render(<FlowSection {...baseProps} section={section()} />);
    expect(screen.getByRole('heading', { name: 'Start' })).toBeInTheDocument();
  });

  it('blocks Next on a missing required field and does not call onDone', async () => {
    const onDone = vi.fn();
    render(<FlowSection {...baseProps} onDone={onDone} section={section()} />);
    await userEvent.click(screen.getByRole('button', { name: 'Submit' }));
    expect(await screen.findByText('Note is required')).toBeInTheDocument();
    expect(onDone).not.toHaveBeenCalled();
  });

  it('reports typed values through onChange', async () => {
    const onChange = vi.fn();
    render(<FlowSection {...baseProps} onChange={onChange} section={section()} />);
    await userEvent.type(screen.getByRole('textbox'), 'x');
    expect(onChange).toHaveBeenLastCalledWith({ main: { note: 'x' } });
  });

  it('calls onDone on the last step once the field is filled', async () => {
    const onDone = vi.fn();
    render(<FlowSection {...baseProps} data={{ main: { note: 'x' } }} onDone={onDone} section={section()} />);
    await userEvent.click(screen.getByRole('button', { name: 'Submit' }));
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it('moves to the next step when not on the last step', async () => {
    const onStepChange = vi.fn();
    const onDone = vi.fn();
    const data = { main: { note: 'x' } };
    render(
      <FlowSection
        {...baseProps}
        data={data}
        isLast={false}
        onStepChange={onStepChange}
        onDone={onDone}
        section={section({ steps: [noteStep('main'), noteStep('second')] })}
      />
    );
    await userEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(onStepChange).toHaveBeenCalledWith(1);
    expect(onDone).not.toHaveBeenCalled();
  });

  it('calls onBack on the first step', async () => {
    const onBack = vi.fn();
    render(<FlowSection {...baseProps} onBack={onBack} isFirst={false} section={section({ steps: [noteStep('main'), noteStep('second')] })} />);
    await userEvent.click(screen.getByRole('button', { name: 'Back' }));
    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it('steps back within the section when past step 0', async () => {
    const onStepChange = vi.fn();
    render(
      <FlowSection
        {...baseProps}
        step={1}
        isFirst={false}
        isLast={false}
        onStepChange={onStepChange}
        section={section({ steps: [noteStep('main'), noteStep('second')] })}
      />
    );
    await userEvent.click(screen.getByRole('button', { name: 'Back' }));
    expect(onStepChange).toHaveBeenCalledWith(0);
  });

  it('disables Back on the first step of the first section', () => {
    render(<FlowSection {...baseProps} section={section()} />);
    expect(screen.getByRole('button', { name: 'Back' })).toBeDisabled();
  });

  it('skips a step hidden by a start condition', () => {
    const hidden: FormStep = {
      id: 'hidden',
      title: 'Hidden step',
      showIf: [{ field: 'start.main.kind', operator: 'eq', value: 'other' }],
      fields: [{ id: 'extra', type: 'text' as const, label: 'Extra' }],
    };
    render(
      <FlowSection
        {...baseProps}
        section={section({
          steps: [noteStep('main'), hidden, noteStep('last')],
          scope: { start: { main: { kind: 'one' } }, furnished: {}, waferPrep: null },
        })}
      />
    );
    expect(screen.queryByText('Hidden step')).not.toBeInTheDocument();
  });

  it('shows the last visible step for an out-of-range step index', () => {
    render(<FlowSection {...baseProps} step={9} section={section({ steps: [noteStep('main'), noteStep('second')] })} />);
    expect(screen.getByText('Step second')).toBeInTheDocument();
  });

  it('shows the empty message and Next for a section with no steps', async () => {
    const onDone = vi.fn();
    render(<FlowSection {...baseProps} onDone={onDone} section={section({ steps: [] })} />);
    expect(screen.getByText('Nothing to fill in here.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Submit' }));
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it('shows Submitting... while submitting', () => {
    render(<FlowSection {...baseProps} submitting section={section()} />);
    expect(screen.getByRole('button', { name: 'Submitting...' })).toBeDisabled();
  });
});
