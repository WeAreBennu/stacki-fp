import { describe, it, expect, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BuildRow } from '@/components/flows/BuildRow';
import type { Build } from '@/lib/flows/types';
import { answersWith } from '../../lib/flows/fixtures';

const build: Build = {
  id: 'b_aaaaaaaaaa',
  type: 'standard',
  name: 'Standard assembly 1',
  dieArrival: null,
  modules: {},
};

function setup(overrides: { build?: Build; waferOn?: boolean; error?: { name?: string; dieArrival?: string } } = {}) {
  const onChange = vi.fn();
  const onRemove = vi.fn();
  const answers = overrides.waferOn
    ? answersWith({ services: { waferPrep: true }, waferPrep: {}, builds: [overrides.build ?? build] })
    : answersWith({ builds: [overrides.build ?? build] });
  render(
    <BuildRow
      build={overrides.build ?? build}
      answers={answers}
      error={overrides.error ?? {}}
      onChange={onChange}
      onRemove={onRemove}
    />,
  );
  return { onChange, onRemove, user: userEvent.setup() };
}

describe('BuildRow', () => {
  it('renames the build as the name is typed', async () => {
    const { onChange, user } = setup();
    await user.type(screen.getByLabelText('Build name'), 'X');
    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({ builds: [expect.objectContaining({ name: 'Standard assembly 1X' })] }),
    );
  });

  it('marks the name input invalid and links the error message', () => {
    setup({ error: { name: 'Enter a build name' } });
    const input = screen.getByLabelText('Build name');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    const message = screen.getByText('Enter a build name');
    expect(input).toHaveAttribute('aria-describedby', message.id);
    expect(message.id).toBe(`build-name-${build.id}-error`);
  });

  it('leaves the name input valid when there is no error', () => {
    setup();
    const input = screen.getByLabelText('Build name');
    expect(input).not.toHaveAttribute('aria-invalid');
    expect(input).not.toHaveAttribute('aria-describedby');
  });

  it('hides the wafer prep die option while wafer prep is off', () => {
    setup();
    const select = screen.getByLabelText('How will the die arrive?');
    expect(within(select).queryByRole('option', { name: 'From wafer prep' })).toBeNull();
    expect(within(select).getByRole('option', { name: 'Tape' })).toBeInTheDocument();
  });

  it('shows the wafer prep die option while wafer prep is on', () => {
    setup({ waferOn: true });
    const select = screen.getByLabelText('How will the die arrive?');
    expect(within(select).getByRole('option', { name: 'From wafer prep' })).toBeInTheDocument();
  });

  it('sets the die arrival when one is chosen', async () => {
    const { onChange, user } = setup();
    await user.selectOptions(screen.getByLabelText('How will the die arrive?'), 'tape');
    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({ builds: [expect.objectContaining({ dieArrival: 'tape' })] }),
    );
  });

  it('clears the die arrival when the placeholder is chosen', async () => {
    const { onChange, user } = setup({ build: { ...build, dieArrival: 'tape' } });
    await user.selectOptions(screen.getByLabelText('How will the die arrive?'), '');
    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({ builds: [expect.objectContaining({ dieArrival: null })] }),
    );
  });

  it('shows a die arrival error and links it to the select', () => {
    setup({ error: { dieArrival: 'Choose how the die arrive' } });
    const select = screen.getByLabelText('How will the die arrive?');
    expect(select).toHaveAttribute('aria-invalid', 'true');
    expect(select).toHaveAttribute('aria-describedby', `build-die-${build.id}-error`);
    expect(screen.getByText('Choose how the die arrive')).toHaveAttribute(
      'id',
      `build-die-${build.id}-error`,
    );
  });

  it('calls onRemove from the remove button', async () => {
    const { onRemove, user } = setup();
    await user.click(screen.getByRole('button', { name: 'Remove Standard assembly 1' }));
    expect(onRemove).toHaveBeenCalledTimes(1);
  });
});
