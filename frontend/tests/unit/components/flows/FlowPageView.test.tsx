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
  onBack: vi.fn(),
  onDone: vi.fn(),
  isFirst: false,
  isLast: false,
  submitting: false,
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

  it('blocks Next with errors across the page and points to them', async () => {
    const onDone = vi.fn();
    render(<FlowPageView {...baseProps} onDone={onDone} page={twoSections} answers={empty()} />);
    await userEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(screen.getByText('Note die is required')).toBeInTheDocument();
    expect(screen.getByText('Note marking is required')).toBeInTheDocument();
    expect(screen.getByText('Some fields on this page need attention.')).toBeInTheDocument();
    expect(screen.getAllByRole('textbox')[0]).toHaveFocus();
    expect(onDone).not.toHaveBeenCalled();
  });

  it('clears a field error once that field changes', async () => {
    render(<FlowPageView {...baseProps} page={twoSections} answers={empty()} />);
    await userEvent.click(screen.getByRole('button', { name: 'Next' }));
    const marking = screen.getByRole('region', { name: 'Step marking' });
    await userEvent.type(within(marking).getByRole('textbox'), 'x');
    expect(screen.queryByText('Note marking is required')).not.toBeInTheDocument();
    expect(screen.getByText('Note die is required')).toBeInTheDocument();
  });

  it('keeps other errors when a field without an error changes', async () => {
    const partly = answersWith({
      builds: [{
        id: 'b1', type: 'standard', name: 'Standard 1', dieArrival: 'tape',
        modules: { dieInfo: { die: { die_note: 'a' } } },
      }],
    });
    render(<FlowPageView {...baseProps} page={twoSections} answers={partly} />);
    await userEvent.click(screen.getByRole('button', { name: 'Next' }));
    const die = screen.getByRole('region', { name: 'Step die' });
    await userEvent.type(within(die).getByRole('textbox'), 'b');
    expect(screen.getByText('Note ids is required')).toBeInTheDocument();
  });

  it('calls onDone when the whole page is valid', async () => {
    const onDone = vi.fn();
    render(<FlowPageView {...baseProps} onDone={onDone} page={twoSections} answers={filled()} />);
    await userEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(onDone).toHaveBeenCalledTimes(1);
    expect(screen.queryByText('Some fields on this page need attention.')).not.toBeInTheDocument();
  });

  it('calls onBack, and disables Back on the first page', async () => {
    const onBack = vi.fn();
    const { rerender } = render(<FlowPageView {...baseProps} onBack={onBack} page={twoSections} answers={empty()} />);
    await userEvent.click(screen.getByRole('button', { name: 'Back' }));
    expect(onBack).toHaveBeenCalledTimes(1);
    rerender(<FlowPageView {...baseProps} isFirst onBack={onBack} page={twoSections} answers={empty()} />);
    expect(screen.getByRole('button', { name: 'Back' })).toBeDisabled();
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
});
