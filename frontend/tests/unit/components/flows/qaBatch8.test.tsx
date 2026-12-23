// QA batch 8 on the page a customer fills in: marking follows the lid, and the
// thickness notices show with their buttons.
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { axe } from 'vitest-axe';
import { FlowPageView } from '@/components/flows/FlowPageView';
import { BUILD_SHEET_FLOW } from '@/lib/flows/buildSheet';
import { groupPages, pageContaining } from '@/lib/flows/pages';
import { resolveFlow } from '@/lib/flows/resolveFlow';
import type { FlowAnswers, SectionPath } from '@/lib/flows/types';
import { answer, buildSection, filledBuild, filledOrder, modules, um, withModule } from '../../lib/flows/qpSheets/sheetFixtures';

const props = { formId: 'f', saveDraft: { save: vi.fn(), saving: false }, showErrors: false, onChange: vi.fn(), onDone: vi.fn() };

function pageFor(answers: FlowAnswers, section: SectionPath, onRuleAction = vi.fn()) {
  const page = pageContaining(groupPages(resolveFlow(BUILD_SHEET_FLOW, modules, answers)), section)!;
  return <FlowPageView {...props} page={page} answers={answers} onRuleAction={onRuleAction} />;
}

const withLid = (lid: string) => filledOrder(withModule(filledBuild('standard', 'waffle_pack'), 'sealing', {
  'sealing.configurations': [{ config_quantity: 100, method: 'lid', lid, seal: 'epoxy' }],
}));
const markingSection = buildSection('marking') as SectionPath;

describe('marking page', () => {
  it('replaces marking with the glass lid options, and brings it back when the lid changes', async () => {
    const { rerender, container } = render(pageFor(withLid('glass'), markingSection));
    expect(screen.getByRole('checkbox', { name: /Scribe the gelpack location/ })).toBeInTheDocument();
    expect(screen.getByRole('checkbox', { name: 'Outside label' })).toBeInTheDocument();
    expect(screen.queryByRole('radio', { name: 'Laser mark' })).not.toBeInTheDocument();
    expect(screen.queryByText(/Mark pin 1 on the device/)).not.toBeInTheDocument();
    expect((await axe(container)).violations).toEqual([]);

    rerender(pageFor(withLid('ceramic'), markingSection));
    expect(screen.getByRole('radio', { name: 'Laser mark' })).toBeInTheDocument();
    expect(screen.queryByRole('checkbox', { name: 'Outside label' })).not.toBeInTheDocument();
  });

  it('asks whether the lid is glass once customer supplied is picked', () => {
    const { rerender } = render(pageFor(withLid('ceramic'), buildSection('sealing') as SectionPath));
    expect(screen.queryByText(/Is the customer supplied lid glass/)).not.toBeInTheDocument();
    rerender(pageFor(withLid('customer'), buildSection('sealing') as SectionPath));
    expect(screen.getAllByText(/Is the customer supplied lid glass/).length).toBeGreaterThan(0);
  });
});

it('tells the customer thick die need thinning for OmPP, with a button to add back grinding', async () => {
  const build = withModule(
    withModule(filledBuild('standard', 'waffle_pack'), 'dieInfo', { 'die.die_thickness': um(13, 'mil') }),
    'package', { 'package.provider': 'qp' },
  );
  const onRuleAction = vi.fn();
  render(pageFor(filledOrder(build), buildSection('package') as SectionPath, onRuleAction));
  expect(screen.getByText(/OmPP packages take die up to 12 mil/)).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Add back grinding' }));
  expect(onRuleAction).toHaveBeenCalledWith({ kind: 'addService', service: 'waferPrep', label: 'Add back grinding' });
});

it('shows the thickness and street width errors on the wafer prep page', () => {
  const order = filledOrder(null, true);
  render(pageFor({ ...order, waferPrep: answer(order.waferPrep!, {
    'backgrind.initial_thickness': um(7, 'mil'), 'backgrind.final_thickness': um(200),
    'dicing.x_index': um(80), 'dicing.street_width': um(80),
  }) }, 'waferPrep'));
  expect(screen.getByText('Final thickness cannot be more than the initial thickness.')).toBeInTheDocument();
  expect(screen.getByText('Street width must be less than the X index.')).toBeInTheDocument();
});
