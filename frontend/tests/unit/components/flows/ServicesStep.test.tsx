import { describe, it, expect, vi } from 'vitest';
import { useState } from 'react';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ServicesStep } from '@/components/flows/ServicesStep';
import type { Build, FlowAnswers } from '@/lib/flows/types';
import { answersWith } from '../../lib/flows/fixtures';

const build: Build = {
  id: 'b_aaaaaaaaaa',
  type: 'standard',
  name: 'Standard assembly 1',
  dieArrival: null,
  modules: {},
};
const buildWithAnswers: Build = { ...build, modules: { dieInfo: { die: { pad_opening: 'x' } } } };
const WAFER_MESSAGE =
  'Turn off wafer prep? Its answers will be removed, and builds using wafer prep die will need a new die arrival.';

interface HarnessProps {
  initial: FlowAnswers;
  confirm: (message: string, label?: string) => Promise<boolean>;
  spy: (next: FlowAnswers) => void;
  errors: Record<string, string>;
}

// Keeps answers in state so typing and ticking update the controlled step.
function Harness({ initial, confirm, spy, errors }: HarnessProps) {
  const [answers, setAnswers] = useState(initial);
  return (
    <ServicesStep
      answers={answers}
      errors={errors}
      confirm={confirm}
      onChange={(next) => {
        spy(next);
        setAnswers(next);
      }}
    />
  );
}

function setup(
  initial: FlowAnswers,
  options: { confirmResult?: boolean; errors?: Record<string, string> } = {},
) {
  const confirm = vi.fn<(message: string, label?: string) => Promise<boolean>>().mockResolvedValue(options.confirmResult ?? true);
  const spy = vi.fn<(next: FlowAnswers) => void>();
  render(
    <Harness initial={initial} confirm={confirm} spy={spy} errors={options.errors ?? {}} />,
  );
  return { confirm, spy, user: userEvent.setup() };
}

describe('ServicesStep service toggles', () => {
  it('ticking Standard assembly adds a build with the default name', async () => {
    const { spy, user } = setup(answersWith({}));
    await user.click(screen.getByRole('checkbox', { name: 'Standard assembly' }));
    expect(spy).toHaveBeenCalledWith(
      expect.objectContaining({
        builds: [expect.objectContaining({ type: 'standard', name: 'Standard assembly 1' })],
      }),
    );
    expect(screen.getByLabelText('Build name')).toHaveValue('Standard assembly 1');
  });

  it('unticking a type with no answers removes its builds without asking', async () => {
    const { confirm, spy, user } = setup(answersWith({ builds: [build] }));
    await user.click(screen.getByRole('checkbox', { name: 'Standard assembly' }));
    expect(confirm).not.toHaveBeenCalled();
    expect(spy).toHaveBeenCalledWith(expect.objectContaining({ builds: [] }));
  });

  it('unticking a type with answers asks, and keeps the builds on cancel', async () => {
    const { confirm, spy, user } = setup(answersWith({ builds: [buildWithAnswers] }), {
      confirmResult: false,
    });
    await user.click(screen.getByRole('checkbox', { name: 'Standard assembly' }));
    expect(confirm).toHaveBeenCalledWith('Remove all Standard assembly builds and their answers?');
    expect(spy).not.toHaveBeenCalled();
    expect(screen.getByLabelText('Build name')).toHaveValue('Standard assembly 1');
  });

  it('unticking a type with answers removes its builds when confirmed', async () => {
    const { spy, user } = setup(answersWith({ builds: [buildWithAnswers] }));
    await user.click(screen.getByRole('checkbox', { name: 'Standard assembly' }));
    expect(spy).toHaveBeenCalledWith(expect.objectContaining({ builds: [] }));
    expect(screen.queryByLabelText('Build name')).toBeNull();
  });

  it('ticking wafer prep turns it on without asking', async () => {
    const { confirm, spy, user } = setup(answersWith({}));
    await user.click(screen.getByRole('checkbox', { name: 'Wafer prep' }));
    expect(confirm).not.toHaveBeenCalled();
    expect(spy).toHaveBeenCalledWith(
      expect.objectContaining({ services: { waferPrep: true }, waferPrep: {} }),
    );
  });

  it('turning off wafer prep with wafer prep die asks and resets the die arrival on confirm', async () => {
    const waferBuild: Build = { ...build, dieArrival: 'wafer_prep' };
    const { confirm, spy, user } = setup(
      answersWith({ services: { waferPrep: true }, waferPrep: {}, builds: [waferBuild] }),
    );
    await user.click(screen.getByRole('checkbox', { name: 'Wafer prep' }));
    expect(confirm).toHaveBeenCalledWith(WAFER_MESSAGE, 'Turn off');
    expect(spy).toHaveBeenLastCalledWith(
      expect.objectContaining({
        services: { waferPrep: false },
        waferPrep: null,
        builds: [expect.objectContaining({ dieArrival: null })],
      }),
    );
    expect(screen.getByLabelText('How will the die arrive?')).toHaveValue('');
  });

  it('turning off wafer prep with no wafer prep answers does not ask', async () => {
    const { confirm, spy, user } = setup(
      answersWith({ services: { waferPrep: true }, waferPrep: {}, builds: [build] }),
    );
    await user.click(screen.getByRole('checkbox', { name: 'Wafer prep' }));
    expect(confirm).not.toHaveBeenCalled();
    expect(spy).toHaveBeenCalledWith(expect.objectContaining({ services: { waferPrep: false } }));
  });

  it('keeps the wafer prep die arrival when turning off is cancelled', async () => {
    const waferBuild: Build = { ...build, dieArrival: 'wafer_prep' };
    const { spy, user } = setup(
      answersWith({ services: { waferPrep: true }, waferPrep: {}, builds: [waferBuild] }),
      { confirmResult: false },
    );
    await user.click(screen.getByRole('checkbox', { name: 'Wafer prep' }));
    expect(spy).not.toHaveBeenCalled();
    expect(screen.getByLabelText('How will the die arrive?')).toHaveValue('wafer_prep');
  });
});

describe('ServicesStep builds', () => {
  it('hides the wafer prep die option while wafer prep is off', () => {
    setup(answersWith({ builds: [build] }));
    const select = screen.getByLabelText('How will the die arrive?');
    expect(within(select).queryByRole('option', { name: 'From wafer prep' })).toBeNull();
  });

  it('shows the wafer prep die option while wafer prep is on', () => {
    setup(answersWith({ services: { waferPrep: true }, waferPrep: {}, builds: [build] }));
    const select = screen.getByLabelText('How will the die arrive?');
    expect(within(select).getByRole('option', { name: 'From wafer prep' })).toBeInTheDocument();
  });

  it('shows an inline error and aria-invalid when the name is cleared', async () => {
    const { user } = setup(answersWith({ builds: [build] }));
    await user.clear(screen.getByLabelText('Build name'));
    expect(screen.getByLabelText('Build name')).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByText('Enter a build name')).toBeInTheDocument();
  });

  it('shows server errors for a build name and die arrival', () => {
    setup(answersWith({ builds: [build] }), {
      errors: {
        [`builds.${build.id}.name`]: 'Name is taken elsewhere',
        [`builds.${build.id}.dieArrival`]: 'Choose how the die arrive',
      },
    });
    expect(screen.getByText('Name is taken elsewhere')).toBeInTheDocument();
    expect(screen.getByText('Choose how the die arrive')).toBeInTheDocument();
  });

  it('shows the order error as an alert', () => {
    setup(answersWith({}), {
      errors: { 'services.order': 'Choose wafer prep or at least one assembly build' },
    });
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Choose wafer prep or at least one assembly build',
    );
  });

  it('removes a build with no answers without asking', async () => {
    const { confirm, spy, user } = setup(answersWith({ builds: [build] }));
    await user.click(screen.getByRole('button', { name: 'Remove Standard assembly 1' }));
    expect(confirm).not.toHaveBeenCalled();
    expect(spy).toHaveBeenCalledWith(expect.objectContaining({ builds: [] }));
  });

  it('removes a build with answers only after confirmation', async () => {
    const { confirm, spy, user } = setup(answersWith({ builds: [buildWithAnswers] }), {
      confirmResult: false,
    });
    await user.click(screen.getByRole('button', { name: 'Remove Standard assembly 1' }));
    expect(confirm).toHaveBeenCalledWith('Remove Standard assembly 1? Its answers will be deleted.');
    expect(spy).not.toHaveBeenCalled();
    expect(screen.getByLabelText('Build name')).toHaveValue('Standard assembly 1');
  });

  it('removes a build with answers when confirmed', async () => {
    const { spy, user } = setup(answersWith({ builds: [buildWithAnswers] }));
    await user.click(screen.getByRole('button', { name: 'Remove Standard assembly 1' }));
    expect(spy).toHaveBeenCalledWith(expect.objectContaining({ builds: [] }));
  });

  it('adds another build of the same type', async () => {
    const { spy, user } = setup(answersWith({ builds: [build] }));
    await user.click(screen.getByRole('button', { name: 'Add another Standard assembly build' }));
    expect(spy).toHaveBeenCalledWith(
      expect.objectContaining({
        builds: [build, expect.objectContaining({ name: 'Standard assembly 2' })],
      }),
    );
  });

  it('disables add at 10 builds and says why', () => {
    const builds = Array.from({ length: 10 }, (_, i) => ({
      ...build,
      id: `b_${String(i).padStart(10, '0')}`,
      name: `Standard assembly ${i + 1}`,
    }));
    setup(answersWith({ builds }));
    expect(
      screen.getByRole('button', { name: 'Add another Standard assembly build' }),
    ).toBeDisabled();
    expect(screen.getByText('At most 10 builds per order')).toBeInTheDocument();
  });

  it('reaches every control with Tab in DOM order', async () => {
    const { user } = setup(
      answersWith({ services: { waferPrep: true }, waferPrep: {}, builds: [build] }),
    );
    const expected = [
      screen.getByRole('checkbox', { name: 'Wafer prep' }),
      screen.getByRole('checkbox', { name: 'Standard assembly' }),
      screen.getByRole('checkbox', { name: 'Overmold' }),
      screen.getByRole('checkbox', { name: 'BGA / Flip chip / COB' }),
      screen.getByLabelText('Build name'),
      screen.getByLabelText('How will the die arrive?'),
      screen.getByRole('button', { name: 'Remove Standard assembly 1' }),
      screen.getByRole('button', { name: 'Add another Standard assembly build' }),
    ];
    for (const element of expected) {
      await user.tab();
      expect(element).toHaveFocus();
    }
  });
});
