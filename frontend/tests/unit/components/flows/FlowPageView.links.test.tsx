import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { axe } from 'vitest-axe';
import { FlowPageView } from '@/components/flows/FlowPageView';
import type { FlowPage } from '@/lib/flows/pages';
import type { FlowAnswers, FlowScope } from '@/lib/flows/types';
import type { FormField } from '@/lib/forms/types';
import { answersWith } from '../../lib/flows/fixtures';

const mil = (value: number) => ({ value, unit: 'mil' });
const units = [{ label: 'mil', value: 'mil' }];
const linked = (ref: string): FormField => ({
  id: 'thickness', type: 'unit', label: 'Die thickness', units, validation: { required: true },
  linkedTo: { ref, source: 'Back grinding and dicing' },
});
const scope: FlowScope = {
  start: {}, furnished: {}, waferPrep: { backgrind: { final_thickness: mil(7) } },
  build: { meta: { type: 'standard', name: 'A', dieArrival: 'wafer_prep', dieFrom: 'wafer_prep' }, modules: { other: { s: { t: mil(3) } } } },
};
const page = (field: FormField): FlowPage => ({
  key: 'build:b1:dieInfo', title: 'Standard 1', group: 'services',
  sections: [{ path: 'build:b1:dieInfo', title: 'Die', module: 'm', scope, steps: [{ id: 'die', title: 'Die', fields: [field] }] }],
});
const answers = (die: Record<string, unknown>): FlowAnswers => answersWith({
  builds: [{ id: 'b1', type: 'standard', name: 'Standard 1', dieArrival: 'wafer_prep', modules: { dieInfo: { die } } }],
});
const props = { formId: 'f', onBack: vi.fn(), isFirst: false, isLast: false, submitting: false };

describe('FlowPageView linked fields', () => {
  it('shows the source value read-only with where it comes from, and opens the source', async () => {
    const onRuleAction = vi.fn();
    const onDone = vi.fn();
    const { container } = render(
      <FlowPageView {...props} onChange={vi.fn()} onDone={onDone} onRuleAction={onRuleAction}
        page={page(linked('waferPrep.backgrind.final_thickness'))} answers={answers({})} />,
    );
    const input = screen.getByRole('spinbutton', { name: 'Die thickness value' });
    expect(input).toHaveValue(7);
    expect(input).toBeDisabled();
    expect(input).toHaveAccessibleDescription(/From Back grinding and dicing/);
    await userEvent.click(screen.getByRole('button', { name: 'Open Back grinding and dicing' }));
    expect(onRuleAction).toHaveBeenCalledWith(expect.objectContaining({ kind: 'goTo', section: 'waferPrep' }));
    await userEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(onDone).toHaveBeenCalled();
    expect((await axe(container)).violations).toEqual([]);
  });

  it('has no open button for a source on the same page, or without an action handler', () => {
    render(<FlowPageView {...props} onChange={vi.fn()} onDone={vi.fn()} onRuleAction={vi.fn()}
      page={page(linked('build.other.s.t'))} answers={answers({})} />);
    expect(screen.getByRole('spinbutton', { name: 'Die thickness value' })).toHaveValue(3);
    expect(screen.queryByRole('button', { name: /^Open/ })).not.toBeInTheDocument();
  });

  it('asks before replacing a value the user typed, and blocks Next until then', async () => {
    const onChange = vi.fn();
    const onDone = vi.fn();
    render(<FlowPageView {...props} onChange={onChange} onDone={onDone}
      page={page(linked('waferPrep.backgrind.final_thickness'))} answers={answers({ thickness: mil(10) })} />);
    expect(screen.getByText('Back grinding and dicing now gives 7 mil. You entered 10 mil.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Open/ })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(onDone).not.toHaveBeenCalled();
    expect(screen.getByText('Confirm the value from Back grinding and dicing')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Use 7 mil' }));
    expect(onChange.mock.lastCall?.[0].builds[0].modules.dieInfo.die.thickness).toEqual(mil(7));
  });
});
