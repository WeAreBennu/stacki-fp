import { describe, it, expect, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { FlowPageView } from '@/components/flows/FlowPageView';
import type { FlowPage } from '@/lib/flows/pages';
import type { FlowAnswers, Section } from '@/lib/flows/types';
import type { FormStep } from '@/lib/forms/types';
import { answersWith } from '../../lib/flows/fixtures';

const noteStep = (id: string, extra: Partial<FormStep> = {}): FormStep => ({
  id,
  title: `Step ${id}`,
  fields: [{ id: `${id}_note`, type: 'text' as const, label: `Note ${id}`, validation: { required: true } }],
  ...extra,
});

const section = (path: Section['path'], steps: FormStep[]): Section => ({
  path, title: path, module: 'm', steps, scope: { start: {}, furnished: {}, waferPrep: null },
});

const page = (sections: Section[], title = 'Standard 1'): FlowPage => ({
  key: sections[0].path, title, group: 'services', sections,
});

const twoSections = page([
  section('build:b1:dieInfo', [noteStep('die'), noteStep('ids')]),
  section('build:b1:marking', [noteStep('marking')]),
]);

const filled = (): FlowAnswers => answersWith({
  builds: [{
    id: 'b1', type: 'standard', name: 'Standard 1', dieArrival: 'tape',
    modules: {
      dieInfo: { die: { die_note: 'a' }, ids: { ids_note: 'b' } },
      marking: { marking: { marking_note: 'c' } },
    },
  }],
});

const empty = (): FlowAnswers => answersWith({
  builds: [{ id: 'b1', type: 'standard', name: 'Standard 1', dieArrival: 'tape', modules: {} }],
});

const baseProps = {
  formId: 'build-sheet',
  onChange: vi.fn(),
  saveDraft: { save: vi.fn(), saving: false },
  onDone: vi.fn(),
  isLast: false,
  submitting: false,
  showErrors: false,
};

describe('FlowPageView', () => {
  it('shows the page title and every step of every section on one page', () => {
    render(<FlowPageView {...baseProps} page={twoSections} answers={empty()} />);
    expect(screen.getByRole('heading', { level: 2, name: 'Standard 1' })).toBeInTheDocument();
    const headings = screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent);
    expect(headings).toEqual(['Step die', 'Step ids', 'Step marking']);
  });

  it('lays the fields out in two columns', () => {
    render(<FlowPageView {...baseProps} page={twoSections} answers={empty()} />);
    const region = screen.getByRole('region', { name: 'Step die' });
    expect(region.querySelector('.md\\:grid-cols-2')).not.toBeNull();
  });

  it('shows a step description under its heading', () => {
    const described = page([section('start', [noteStep('a', { description: 'About this step' })])]);
    render(<FlowPageView {...baseProps} page={described} answers={answersWith({})} />);
    expect(screen.getByText('About this step')).toBeInTheDocument();
  });

  it('writes a typed value into the right section and step', async () => {
    const onChange = vi.fn();
    render(<FlowPageView {...baseProps} onChange={onChange} page={twoSections} answers={empty()} />);
    const marking = screen.getByRole('region', { name: 'Step marking' });
    await userEvent.type(within(marking).getByRole('textbox'), 'x');
    const next: FlowAnswers = onChange.mock.lastCall?.[0];
    expect(next.builds[0].modules.marking).toEqual({ marking: { marking_note: 'x' } });
  });

  it('moves on with Next even while fields are empty, showing no errors yet', async () => {
    const onDone = vi.fn();
    render(<FlowPageView {...baseProps} onDone={onDone} page={twoSections} answers={empty()} />);
    await userEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(onDone).toHaveBeenCalledTimes(1);
    expect(screen.queryByText('Note die is required')).not.toBeInTheDocument();
    expect(screen.queryByText('Some fields on this page need attention.')).not.toBeInTheDocument();
  });

  it('after a submit attempt shows the errors across the page and points to them', () => {
    render(<FlowPageView {...baseProps} showErrors page={twoSections} answers={empty()} />);
    expect(screen.getByText('Note die is required')).toBeInTheDocument();
    expect(screen.getByText('Note marking is required')).toBeInTheDocument();
    expect(screen.getByText('Some fields on this page need attention.')).toBeInTheDocument();
    expect(screen.getAllByRole('textbox')[0]).toHaveFocus();
  });

  it('drops an error once its field is answered', () => {
    const partly = answersWith({
      builds: [{
        id: 'b1', type: 'standard', name: 'Standard 1', dieArrival: 'tape',
        modules: { dieInfo: { die: { die_note: 'a' } } },
      }],
    });
    render(<FlowPageView {...baseProps} showErrors page={twoSections} answers={partly} />);
    expect(screen.queryByText('Note die is required')).not.toBeInTheDocument();
    expect(screen.getByText('Note ids is required')).toBeInTheDocument();
  });

  it('shows no attention alert on a valid page after a submit attempt', () => {
    render(<FlowPageView {...baseProps} showErrors page={twoSections} answers={filled()} />);
    expect(screen.queryByText('Some fields on this page need attention.')).not.toBeInTheDocument();
  });

  it('has Save Draft in place of Back, on every page', async () => {
    const save = vi.fn();
    render(<FlowPageView {...baseProps} saveDraft={{ save, saving: false }} page={twoSections} answers={empty()} />);
    expect(screen.queryByRole('button', { name: 'Back' })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Save Draft' }));
    expect(save).toHaveBeenCalledTimes(1);
  });

  it('labels the last page Submit, and Submitting... while submitting', () => {
    const { rerender } = render(<FlowPageView {...baseProps} isLast page={twoSections} answers={filled()} />);
    expect(screen.getByRole('button', { name: 'Submit' })).toBeEnabled();
    rerender(<FlowPageView {...baseProps} isLast submitting page={twoSections} answers={filled()} />);
    expect(screen.getByRole('button', { name: 'Submitting...' })).toBeDisabled();
  });

  it('shows the empty message for a page with no steps and still moves on', async () => {
    const onDone = vi.fn();
    render(<FlowPageView {...baseProps} onDone={onDone} page={page([section('start', [])])} answers={answersWith({})} />);
    expect(screen.getByText('Nothing to fill in here.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it('blocks Next when a visible branching question is unanswered, then moves on once answered', async () => {
    const onDone = vi.fn();
    const onNextBlocked = vi.fn();
    const branching = new Set(['m:die.die_note']);
    const { rerender } = render(
      <FlowPageView
        {...baseProps}
        onDone={onDone}
        onNextBlocked={onNextBlocked}
        branchingFields={branching}
        page={twoSections}
        answers={empty()}
      />,
    );

    await userEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(onDone).not.toHaveBeenCalled();
    expect(onNextBlocked).toHaveBeenCalledTimes(1);
    expect(screen.getByText('Note die is required')).toBeInTheDocument();
    expect(screen.getByText('Answer the required branching questions on this page to continue.')).toBeInTheDocument();

    const answeredBranch = answersWith({
      builds: [{
        id: 'b1', type: 'standard', name: 'Standard 1', dieArrival: 'tape',
        modules: { dieInfo: { die: { die_note: 'yes' } } },
      }],
    });
    rerender(
      <FlowPageView
        {...baseProps}
        onDone={onDone}
        onNextBlocked={onNextBlocked}
        branchingFields={branching}
        page={twoSections}
        answers={answeredBranch}
      />,
    );
    // Non-branching required fields (ids_note, marking_note) are still empty, but Next moves on.
    await userEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it('shows value constraint errors immediately as the user inputs them without flagging blank required fields', () => {
    const step: FormStep = {
      id: 'dicing',
      title: 'Dicing',
      fields: [
        { id: 'required_blank', type: 'text', label: 'Blank required', validation: { required: true } },
        {
          id: 'street_width',
          type: 'unit',
          label: 'Street width',
          units: [
            { value: 'um', label: 'µm', conversionFactor: 1 },
            { value: 'mil', label: 'mil', conversionFactor: 25.4 },
          ],
          validation: { required: true, min: 45, minUnit: 'um', minMessage: 'Street width must be at least 45 µm' },
        },
      ],
    };
    const p = page([section('waferPrep', [step])], 'Wafer Prep');
    const answers = answersWith({
      services: { waferPrep: true },
      waferPrep: { dicing: { street_width: { value: 20, unit: 'um' } } },
    });
    render(<FlowPageView {...baseProps} page={p} answers={answers} />);
    expect(screen.getByText('Street width must be at least 45 µm')).toBeInTheDocument();
    expect(screen.queryByText('Blank required is required')).not.toBeInTheDocument();
    expect(screen.queryByText('Some fields on this page need attention.')).not.toBeInTheDocument();
  });
});
