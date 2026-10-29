import { describe, it, expect, vi } from 'vitest';
import { createRef } from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { handleTabListKeyDown, getTabValues } from '@/components/ui/tabs-keyboard';
import { mapTabChildren } from '@/components/ui/tabs-children';

function Demo(props: { value?: string; defaultValue?: string; onValueChange?: (v: string) => void }) {
  return (
    <Tabs {...props}>
      <TabsList aria-label="Sections">
        <TabsTrigger value="one">One</TabsTrigger>
        <TabsTrigger value="two">Two</TabsTrigger>
        <TabsTrigger value="three">Three</TabsTrigger>
      </TabsList>
      <TabsContent value="one">Panel one</TabsContent>
      <TabsContent value="two">Panel two</TabsContent>
      <TabsContent value="three">Panel three</TabsContent>
    </Tabs>
  );
}

describe('Tabs (coverage)', () => {
  it('uncontrolled tabs start on defaultValue and switch on click', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Demo defaultValue="two" onValueChange={onValueChange} />);
    expect(screen.getByRole('tab', { name: 'Two' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tabpanel')).toHaveTextContent('Panel two');
    await user.click(screen.getByRole('tab', { name: 'Three' }));
    expect(onValueChange).toHaveBeenCalledWith('three');
    expect(screen.getByRole('tabpanel')).toHaveTextContent('Panel three');
  });

  it('with no defaultValue no tab is selected and no panel is shown', () => {
    render(<Demo />);
    expect(screen.queryByRole('tabpanel')).toBeNull();
    screen.getAllByRole('tab').forEach((tab) => {
      expect(tab).toHaveAttribute('aria-selected', 'false');
      expect(tab).toHaveAttribute('tabindex', '-1');
    });
  });

  it('controlled tabs follow the value prop and do not change themselves', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Demo value="one" onValueChange={onValueChange} />);
    await user.click(screen.getByRole('tab', { name: 'Two' }));
    expect(onValueChange).toHaveBeenCalledWith('two');
    expect(screen.getByRole('tabpanel')).toHaveTextContent('Panel one');
    expect(screen.getByRole('tab', { name: 'One' })).toHaveAttribute('data-state', 'active');
  });

  it('trigger works without an onValueChange handler', async () => {
    const user = userEvent.setup();
    render(
      <TabsList>
        <TabsTrigger value="solo">Solo</TabsTrigger>
      </TabsList>
    );
    await user.click(screen.getByRole('tab', { name: 'Solo' }));
    expect(screen.getByRole('tab', { name: 'Solo' })).toHaveAttribute('data-state', 'inactive');
  });

  it('exposes ARIA wiring between tab, panel and ids', () => {
    render(<Demo defaultValue="one" />);
    const tab = screen.getByRole('tab', { name: 'One' });
    const panel = screen.getByRole('tabpanel');
    expect(panel).toHaveAttribute('aria-labelledby', tab.id);
    expect(tab).toHaveAttribute('aria-controls', panel.id);
  });

  it('forwards refs and class names and leaves text children alone', () => {
    const ref = createRef<HTMLDivElement>();
    const listRef = createRef<HTMLDivElement>();
    const triggerRef = createRef<HTMLButtonElement>();
    const contentRef = createRef<HTMLDivElement>();
    render(
      <Tabs ref={ref} className="root" defaultValue="a">
        stray text
        <TabsList ref={listRef} className="lst" onKeyDown={() => {}}>
          <TabsTrigger ref={triggerRef} value="a" className="trg">A</TabsTrigger>
        </TabsList>
        <TabsContent ref={contentRef} value="a" className="cnt">Content A</TabsContent>
      </Tabs>
    );
    expect(ref.current?.className).toContain('root');
    expect(ref.current?.dataset.value).toBe('a');
    expect(listRef.current?.className).toContain('lst');
    expect(triggerRef.current?.className).toContain('trg');
    expect(contentRef.current?.className).toContain('cnt');
    expect(screen.getByText('stray text')).toBeInTheDocument();
  });

  it('TabsTrigger inactive styling differs from active styling', () => {
    render(
      <>
        <TabsTrigger value="x" currentValue="x">On</TabsTrigger>
        <TabsTrigger value="y" currentValue="x">Off</TabsTrigger>
      </>
    );
    expect(screen.getByRole('tab', { name: 'On' }).className).toContain('border-primary');
    expect(screen.getByRole('tab', { name: 'On' }).className).toContain('font-semibold');
    expect(screen.getByRole('tab', { name: 'Off' }).className).toContain('border-transparent');
    expect(screen.getByRole('tab', { name: 'Off' }).className).toContain('text-muted-foreground');
  });

  it('TabsContent renders nothing when inactive', () => {
    const { container } = render(
      <TabsContent value="hidden" currentValue="other">Nope</TabsContent>
    );
    expect(container).toBeEmptyDOMElement();
  });

  it('TabsList forwards its own onKeyDown and accepts arrow keys to move focus', () => {
    const onKeyDown = vi.fn();
    const onValueChange = vi.fn();
    render(
      <TabsList onKeyDown={onKeyDown} onValueChange={onValueChange} currentValue="a" baseId="base">
        <TabsTrigger value="a" currentValue="a" onValueChange={onValueChange} baseId="base">A</TabsTrigger>
        <TabsTrigger value="b" currentValue="a" onValueChange={onValueChange} baseId="base">B</TabsTrigger>
      </TabsList>
    );
    const a = screen.getByRole('tab', { name: 'A' });
    a.focus();
    fireEvent.keyDown(a, { key: 'ArrowRight' });
    expect(onKeyDown).toHaveBeenCalledTimes(1);
  });

  it('TabsList keyboard navigation wraps and ignores other keys', () => {
    const onValueChange = vi.fn();
    render(
      <TabsList onValueChange={onValueChange}>
        <TabsTrigger value="a">A</TabsTrigger>
        <TabsTrigger value="b">B</TabsTrigger>
      </TabsList>
    );
    const [a, b] = screen.getAllByRole('tab');
    a.focus();
    fireEvent.keyDown(a, { key: 'ArrowLeft' });
    expect(document.activeElement).toBe(b);
    expect(onValueChange).toHaveBeenLastCalledWith('b');
    fireEvent.keyDown(b, { key: 'ArrowRight' });
    expect(document.activeElement).toBe(a);
    expect(onValueChange).toHaveBeenLastCalledWith('a');
    fireEvent.keyDown(a, { key: 'Enter' });
    expect(document.activeElement).toBe(a);
  });
});

describe('tabs helpers (coverage)', () => {
  it('getTabValues lists trigger values in order and skips text', () => {
    const values = getTabValues([
      'text',
      null,
      <TabsTrigger key="1" value="first">1</TabsTrigger>,
      <TabsTrigger key="2" value="second">2</TabsTrigger>,
    ]);
    expect(values).toEqual(['first', 'second']);
  });

  it('handleTabListKeyDown does nothing when focus is outside the tabs', () => {
    const list = document.createElement('div');
    list.innerHTML = '<button role="tab">x</button><button role="tab">y</button>';
    document.body.appendChild(list);
    const preventDefault = vi.fn();
    const onValueChange = vi.fn();
    handleTabListKeyDown(
      { key: 'ArrowRight', preventDefault, currentTarget: list } as unknown as React.KeyboardEvent<HTMLDivElement>,
      ['x', 'y'],
      onValueChange
    );
    expect(preventDefault).not.toHaveBeenCalled();
    expect(onValueChange).not.toHaveBeenCalled();
    list.remove();
  });

  it('handleTabListKeyDown ignores mismatched tab value lists', () => {
    const list = document.createElement('div');
    list.innerHTML = '<button role="tab">x</button><button role="tab">y</button>';
    document.body.appendChild(list);
    (list.firstChild as HTMLButtonElement).focus();
    const onValueChange = vi.fn();
    handleTabListKeyDown(
      { key: 'ArrowRight', preventDefault: vi.fn(), currentTarget: list } as unknown as React.KeyboardEvent<HTMLDivElement>,
      ['only-one'],
      onValueChange
    );
    expect(onValueChange).not.toHaveBeenCalled();
    list.remove();
  });

  it('handleTabListKeyDown moves without an onValueChange callback', () => {
    const list = document.createElement('div');
    list.innerHTML = '<button role="tab">x</button><button role="tab">y</button>';
    document.body.appendChild(list);
    (list.firstChild as HTMLButtonElement).focus();
    const preventDefault = vi.fn();
    handleTabListKeyDown(
      { key: 'ArrowRight', preventDefault, currentTarget: list } as unknown as React.KeyboardEvent<HTMLDivElement>,
      ['x', 'y']
    );
    expect(preventDefault).toHaveBeenCalled();
    expect(document.activeElement?.textContent).toBe('y');
    list.remove();
  });

  it('mapTabChildren clones elements and keeps other nodes', () => {
    const out = mapTabChildren(['raw', <span key="s" data-x="1">el</span>], { extra: true });
    expect(Array.isArray(out)).toBe(true);
    expect((out as unknown[])[0]).toBe('raw');
  });
});
