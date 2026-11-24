import { describe, it, expect, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { FlowOutline, type OutlineItem } from '@/components/flows/FlowOutline';

const items: OutlineItem[] = [
  { path: 'start', title: 'Start', status: 'complete' },
  { path: 'services', title: 'Services', status: 'in_progress' },
  { path: 'build:b_aaaaaaaaaa:assembly', title: 'Assembly', group: 'Standard assembly 1', status: 'not_started' },
  { path: 'build:b_aaaaaaaaaa:packaging', title: 'Packaging', group: 'Standard assembly 1', status: 'needs_attention' },
  { path: 'ending', title: 'Ending', status: 'complete' },
];

function setup(overrides: { canJump?: boolean; current?: 'services' | 'ending' } = {}) {
  const onJump = vi.fn();
  render(
    <FlowOutline
      items={items}
      current={overrides.current ?? 'services'}
      canJump={overrides.canJump ?? true}
      onJump={onJump}
    />,
  );
  return { onJump, nav: screen.getByRole('navigation', { name: 'Build sheet sections' }) };
}

describe('FlowOutline', () => {
  it('enables only start and services when canJump is false', () => {
    const { nav } = setup({ canJump: false });
    expect(within(nav).getByRole('button', { name: 'Start, Complete' })).toBeEnabled();
    expect(within(nav).getByRole('button', { name: 'Services, In progress' })).toBeEnabled();
    expect(within(nav).getByRole('button', { name: 'Assembly, Not started' })).toBeDisabled();
    expect(within(nav).getByRole('button', { name: 'Ending, Complete' })).toBeDisabled();
  });

  it('calls onJump with the path of an enabled item', async () => {
    const user = userEvent.setup();
    const { nav, onJump } = setup();
    await user.click(within(nav).getByRole('button', { name: 'Ending, Complete' }));
    expect(onJump).toHaveBeenCalledWith('ending');
  });

  it('marks the current item with aria-current', () => {
    const { nav } = setup({ current: 'services' });
    expect(within(nav).getByRole('button', { name: 'Services, In progress' })).toHaveAttribute('aria-current', 'step');
    expect(within(nav).getByRole('button', { name: 'Start, Complete' })).not.toHaveAttribute('aria-current');
  });

  it('shows a build group heading once for its sections', () => {
    const { nav } = setup();
    const headings = within(nav).getAllByRole('heading', { level: 3 }).filter((h) => h.textContent === 'Standard assembly 1');
    expect(headings).toHaveLength(1);
  });

  it('counts complete sections in the progress line', () => {
    const { nav } = setup();
    expect(within(nav).getByText('2 of 5 sections complete')).toBeInTheDocument();
  });

  it('toggles aria-expanded on the Sections button and closes the drawer on choice', async () => {
    const user = userEvent.setup();
    const { onJump } = setup();
    const toggle = screen.getByRole('button', { name: 'Sections' });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await user.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    const dialog = screen.getByRole('dialog', { name: 'Sections' });
    await user.click(within(dialog).getByRole('button', { name: 'Start, Complete' }));
    expect(onJump).toHaveBeenCalledWith('start');
    expect(screen.queryByRole('dialog', { name: 'Sections' })).not.toBeInTheDocument();
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
  });

  it('closes the drawer on Escape', async () => {
    const user = userEvent.setup();
    setup();
    const toggle = screen.getByRole('button', { name: 'Sections' });
    await user.click(toggle);
    expect(screen.getByRole('dialog', { name: 'Sections' })).toBeInTheDocument();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog', { name: 'Sections' })).not.toBeInTheDocument();
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
  });

  it('calls onJump and closes the drawer when a drawer item is chosen', async () => {
    const user = userEvent.setup();
    const { onJump } = setup();
    await user.click(screen.getByRole('button', { name: 'Sections' }));
    const dialog = screen.getByRole('dialog', { name: 'Sections' });
    await user.click(within(dialog).getByRole('button', { name: 'Ending, Complete' }));
    expect(onJump).toHaveBeenCalledWith('ending');
    expect(screen.queryByRole('dialog', { name: 'Sections' })).not.toBeInTheDocument();
  });

  it('flags needs_attention items with a visual ! badge and screen reader text alternative', () => {
    const { nav } = setup();
    const errorBtn = within(nav).getByRole('button', { name: 'Packaging, Needs attention, has errors' });
    expect(errorBtn).toBeInTheDocument();
    const badge = within(errorBtn).getByText('!');
    expect(badge).toHaveAttribute('aria-hidden', 'true');

    const okBtn = within(nav).getByRole('button', { name: 'Start, Complete' });
    expect(within(okBtn).queryByText('!')).not.toBeInTheDocument();
  });
});
