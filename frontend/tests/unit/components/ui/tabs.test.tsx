import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';

describe('Tabs', () => {
  it('switches content when a nested TabsTrigger inside TabsList is clicked', async () => {
    const user = userEvent.setup();

    render(
      <Tabs defaultValue="a">
        <TabsList>
          <TabsTrigger value="a">A</TabsTrigger>
          <TabsTrigger value="b">B</TabsTrigger>
        </TabsList>
        <TabsContent value="a">Content A</TabsContent>
        <TabsContent value="b">Content B</TabsContent>
      </Tabs>
    );

    expect(screen.getByText('Content A')).toBeInTheDocument();
    expect(screen.queryByText('Content B')).not.toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: 'B' }));

    expect(screen.getByText('Content B')).toBeInTheDocument();
    expect(screen.queryByText('Content A')).not.toBeInTheDocument();
  });

  it('marks the active trigger with aria-selected', async () => {
    const user = userEvent.setup();

    render(
      <Tabs defaultValue="a">
        <TabsList>
          <TabsTrigger value="a">A</TabsTrigger>
          <TabsTrigger value="b">B</TabsTrigger>
        </TabsList>
        <TabsContent value="a">Content A</TabsContent>
        <TabsContent value="b">Content B</TabsContent>
      </Tabs>
    );

    expect(screen.getByRole('tab', { name: 'A' })).toHaveAttribute('aria-selected', 'true');

    await user.click(screen.getByRole('tab', { name: 'B' }));

    expect(screen.getByRole('tab', { name: 'B' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tab', { name: 'A' })).toHaveAttribute('aria-selected', 'false');
  });
  it('gives TabsList role="tablist" with an accessible name', () => {
    render(
      <Tabs defaultValue="a">
        <TabsList aria-label="Login method">
          <TabsTrigger value="a">A</TabsTrigger>
          <TabsTrigger value="b">B</TabsTrigger>
        </TabsList>
        <TabsContent value="a">Content A</TabsContent>
        <TabsContent value="b">Content B</TabsContent>
      </Tabs>
    );

    expect(screen.getByRole('tablist', { name: 'Login method' })).toBeInTheDocument();
  });

  it('associates each tab with its panel via aria-controls and aria-labelledby', () => {
    render(
      <Tabs defaultValue="a">
        <TabsList aria-label="Login method">
          <TabsTrigger value="a">A</TabsTrigger>
          <TabsTrigger value="b">B</TabsTrigger>
        </TabsList>
        <TabsContent value="a">Content A</TabsContent>
        <TabsContent value="b">Content B</TabsContent>
      </Tabs>
    );

    const tabA = screen.getByRole('tab', { name: 'A' });
    const panelA = screen.getByRole('tabpanel');

    expect(tabA).toHaveAttribute('aria-controls', panelA.id);
    expect(panelA).toHaveAttribute('aria-labelledby', tabA.id);
  });

  it('moves focus and selection to the next tab on ArrowRight, wrapping at the end', async () => {
    const user = userEvent.setup();

    render(
      <Tabs defaultValue="a">
        <TabsList aria-label="Login method">
          <TabsTrigger value="a">A</TabsTrigger>
          <TabsTrigger value="b">B</TabsTrigger>
        </TabsList>
        <TabsContent value="a">Content A</TabsContent>
        <TabsContent value="b">Content B</TabsContent>
      </Tabs>
    );

    const tabA = screen.getByRole('tab', { name: 'A' });
    const tabB = screen.getByRole('tab', { name: 'B' });

    tabA.focus();
    await user.keyboard('{ArrowRight}');

    expect(tabB).toHaveFocus();
    expect(tabB).toHaveAttribute('aria-selected', 'true');

    await user.keyboard('{ArrowRight}');

    expect(tabA).toHaveFocus();
    expect(tabA).toHaveAttribute('aria-selected', 'true');
  });

  it('moves focus and selection to the previous tab on ArrowLeft, wrapping at the start', async () => {
    const user = userEvent.setup();

    render(
      <Tabs defaultValue="a">
        <TabsList aria-label="Login method">
          <TabsTrigger value="a">A</TabsTrigger>
          <TabsTrigger value="b">B</TabsTrigger>
        </TabsList>
        <TabsContent value="a">Content A</TabsContent>
        <TabsContent value="b">Content B</TabsContent>
      </Tabs>
    );

    const tabA = screen.getByRole('tab', { name: 'A' });
    const tabB = screen.getByRole('tab', { name: 'B' });

    tabA.focus();
    await user.keyboard('{ArrowLeft}');

    expect(tabB).toHaveFocus();
    expect(tabB).toHaveAttribute('aria-selected', 'true');
  });

  it('ignores non-element children of Tabs and TabsList', () => {
    render(
      <Tabs defaultValue="a">
        {'stray text before the list'}
        <TabsList aria-label="Login method">
          {'stray text before the trigger'}
          <TabsTrigger value="a">A</TabsTrigger>
        </TabsList>
        <TabsContent value="a">Content A</TabsContent>
      </Tabs>
    );

    expect(screen.getByText('stray text before the list')).toBeInTheDocument();
    expect(screen.getByText('stray text before the trigger')).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'A' })).toBeInTheDocument();
  });

  it('ignores keys other than ArrowLeft/ArrowRight and keeps focus on the current tab', async () => {
    const user = userEvent.setup();

    render(
      <Tabs defaultValue="a">
        <TabsList aria-label="Login method">
          <TabsTrigger value="a">A</TabsTrigger>
          <TabsTrigger value="b">B</TabsTrigger>
        </TabsList>
        <TabsContent value="a">Content A</TabsContent>
        <TabsContent value="b">Content B</TabsContent>
      </Tabs>
    );

    const tabA = screen.getByRole('tab', { name: 'A' });
    tabA.focus();
    await user.keyboard('{ArrowDown}');

    expect(tabA).toHaveFocus();
    expect(tabA).toHaveAttribute('aria-selected', 'true');
  });

  it('does nothing on ArrowRight when focus is outside the tablist', async () => {
    const user = userEvent.setup();

    render(
      <>
        <button type="button">Outside</button>
        <Tabs defaultValue="a">
          <TabsList aria-label="Login method">
            <TabsTrigger value="a">A</TabsTrigger>
            <TabsTrigger value="b">B</TabsTrigger>
          </TabsList>
          <TabsContent value="a">Content A</TabsContent>
          <TabsContent value="b">Content B</TabsContent>
        </Tabs>
      </>
    );

    const outside = screen.getByRole('button', { name: 'Outside' });
    const tabA = screen.getByRole('tab', { name: 'A' });
    outside.focus();

    const list = screen.getByRole('tablist');
    list.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));

    expect(tabA).toHaveAttribute('aria-selected', 'true');
  });

  it('calls a caller-supplied onKeyDown without losing arrow-key navigation', async () => {
    const user = userEvent.setup();
    const onKeyDown = vi.fn();

    render(
      <Tabs defaultValue="a">
        <TabsList aria-label="Login method" onKeyDown={onKeyDown}>
          <TabsTrigger value="a">A</TabsTrigger>
          <TabsTrigger value="b">B</TabsTrigger>
        </TabsList>
        <TabsContent value="a">Content A</TabsContent>
        <TabsContent value="b">Content B</TabsContent>
      </Tabs>
    );

    const tabA = screen.getByRole('tab', { name: 'A' });
    const tabB = screen.getByRole('tab', { name: 'B' });

    tabA.focus();
    await user.keyboard('{ArrowRight}');

    expect(onKeyDown).toHaveBeenCalled();
    expect(tabB).toHaveFocus();
    expect(tabB).toHaveAttribute('aria-selected', 'true');
  });

  it('keeps role="tablist" even if a caller passes a conflicting role', () => {
    render(
      <Tabs defaultValue="a">
        <TabsList aria-label="Login method" role="presentation">
          <TabsTrigger value="a">A</TabsTrigger>
        </TabsList>
        <TabsContent value="a">Content A</TabsContent>
      </Tabs>
    );

    expect(screen.getByRole('tablist')).toBeInTheDocument();
  });

  it('spaces the tabs apart by the same amount as the list padding', () => {
    render(
      <Tabs defaultValue="a">
        <TabsList data-testid="list">
          <TabsTrigger value="a">A</TabsTrigger>
          <TabsTrigger value="b">B</TabsTrigger>
        </TabsList>
      </Tabs>
    );
    const list = screen.getByTestId('list');
    expect(list).toHaveClass('p-1');
    expect(list).toHaveClass('gap-1');
  });
});
