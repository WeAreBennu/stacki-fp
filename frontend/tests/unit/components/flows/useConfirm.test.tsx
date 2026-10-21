import { describe, it, expect } from 'vitest';
import { render, screen, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useConfirm } from '@/components/flows/useConfirm';

type Confirm = ReturnType<typeof useConfirm>['confirm'];

function Harness({ onReady }: { onReady: (confirm: Confirm) => void }) {
  const { confirm, dialog } = useConfirm();
  onReady(confirm);
  return <div>{dialog}</div>;
}

function setup() {
  let confirm: Confirm | undefined;
  render(<Harness onReady={(c) => (confirm = c)} />);
  return { ask: (...args: Parameters<Confirm>) => confirm!(...args) };
}

describe('useConfirm', () => {
  it('resolves true when the confirm button is clicked, with the default label', async () => {
    const { ask } = setup();
    let result: Promise<boolean> | undefined;
    act(() => {
      result = ask('Delete the build?');
    });
    expect(await screen.findByText('Delete the build?')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Remove' }));
    await expect(result).resolves.toBe(true);
  });

  it('uses a custom confirm label', async () => {
    const { ask } = setup();
    act(() => {
      void ask('Discard changes?', 'Discard');
    });
    await userEvent.click(await screen.findByRole('button', { name: 'Discard' }));
  });

  it('resolves false when Cancel is clicked', async () => {
    const { ask } = setup();
    let result: Promise<boolean> | undefined;
    act(() => {
      result = ask('Delete?');
    });
    await userEvent.click(await screen.findByRole('button', { name: 'Cancel' }));
    await expect(result).resolves.toBe(false);
  });

  it('resolves false when Escape is pressed', async () => {
    const { ask } = setup();
    let result: Promise<boolean> | undefined;
    act(() => {
      result = ask('Delete?');
    });
    await screen.findByRole('button', { name: 'Cancel' });
    await userEvent.keyboard('{Escape}');
    await expect(result).resolves.toBe(false);
  });

  it('resolves an earlier pending confirm false when a new one starts', async () => {
    const { ask } = setup();
    let first: Promise<boolean> | undefined;
    act(() => {
      first = ask('First?');
      ask('Second?');
    });
    await expect(first).resolves.toBe(false);
  });
});
