import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { Button } from '@/components/ui/button';
import { Toggle } from '@/components/ui/toggle';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Card } from '@/components/ui/card';

describe('QP brand styling of the ui primitives', () => {
  it('primary button darkens to primary-hover and uses the outline focus', () => {
    render(<Button>Save</Button>);
    const btn = screen.getByRole('button', { name: 'Save' });
    expect(btn.className).toContain('hover:bg-primary-hover');
    expect(btn.className).toContain('font-semibold');
    expect(btn.className).toContain('focus-visible:outline-ring');
    expect(btn.className).not.toContain('ring-3');
  });

  it('destructive button is tinted, not a solid fill, until hover', () => {
    render(<Button variant="destructive">Delete user</Button>);
    const cls = screen.getByRole('button', { name: 'Delete user' }).className;
    expect(cls).toContain('bg-accent');
    expect(cls).toContain('border-destructive');
    expect(cls).toContain('text-destructive');
    expect(cls).toContain('hover:bg-destructive');
  });

  it('outline button sits on card with an input border and shadow-xs', () => {
    render(<Button variant="outline">Cancel</Button>);
    const cls = screen.getByRole('button', { name: 'Cancel' }).className;
    expect(cls).toContain('border-input');
    expect(cls).toContain('bg-card');
    expect(cls).toContain('shadow-xs');
    expect(cls).toContain('hover:bg-accent');
  });

  it('chip toggle exposes aria-pressed and fills charcoal when on', async () => {
    const user = userEvent.setup();
    const onPressedChange = vi.fn();
    render(
      <Toggle variant="chip" onPressedChange={onPressedChange}>
        Submitted
      </Toggle>
    );
    const chip = screen.getByRole('button', { name: 'Submitted' });
    expect(chip).toHaveAttribute('aria-pressed', 'false');
    expect(chip.className).toContain('data-[state=on]:bg-foreground');
    expect(chip.className).toContain('font-mono');
    expect(chip.className).toContain('h-8');
    await user.click(chip);
    expect(chip).toHaveAttribute('aria-pressed', 'true');
    expect(chip).toHaveAttribute('data-state', 'on');
    expect(onPressedChange).toHaveBeenCalledWith(true);
  });

  it('table is ruled with 2px border-strong top and bottom and eyebrow headers', () => {
    render(
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>ID</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow>
            <TableCell>abc12345</TableCell>
          </TableRow>
        </TableBody>
      </Table>
    );
    const table = screen.getByRole('table');
    expect(table.className).toContain('border-y-2');
    expect(table.className).toContain('border-border-strong');
    const head = screen.getByRole('columnheader', { name: 'ID' });
    expect(head.className).toContain('uppercase');
    expect(screen.getByText('abc12345').closest('tr')?.className).toContain('hover:bg-accent');
  });

  it('card has no shadow', () => {
    render(<Card data-testid="card" />);
    expect(screen.getByTestId('card').className).not.toMatch(/shadow/);
  });
});
