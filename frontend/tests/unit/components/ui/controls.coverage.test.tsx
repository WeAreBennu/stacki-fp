import { describe, it, expect, vi } from 'vitest';
import { createRef } from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Button, buttonVariants } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Toggle, toggleVariants } from '@/components/ui/toggle';
import { Slider } from '@/components/ui/slider';
import { Accordion, AccordionItem, AccordionTrigger, AccordionContent } from '@/components/ui/accordion';
import { Dialog, DialogTrigger, DialogContent, DialogHeader, DialogFooter, DialogTitle, DialogDescription, DialogClose } from '@/components/ui/dialog';
import { Tooltip, TooltipTrigger, TooltipContent, TooltipProvider } from '@/components/ui/tooltip';
import { Collapsible, CollapsibleTrigger, CollapsibleContent } from '@/components/ui/collapsible';
import { Popover, PopoverTrigger, PopoverContent } from '@/components/ui/popover';
import { Sheet, SheetTrigger, SheetContent, SheetHeader, SheetTitle, SheetDescription } from '@/components/ui/sheet';

describe('form controls (coverage)', () => {
  it('Button forwards props, applies variant and size, and fires onClick', async () => {
    const onClick = vi.fn();
    const ref = createRef<HTMLButtonElement>();
    render(
      <Button ref={ref} variant="destructive" size="sm" onClick={onClick} className="b">
        Remove
      </Button>
    );
    const btn = screen.getByRole('button', { name: 'Remove' });
    expect(btn.className).toContain('text-destructive');
    expect(btn.className).toContain('h-8');
    expect(btn.className).toContain('b');
    await userEvent.setup().click(btn);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('Button defaults and buttonVariants build class strings', () => {
    render(<Button>Save</Button>);
    expect(screen.getByRole('button', { name: 'Save' }).className).toContain('bg-primary');
    expect(buttonVariants({ variant: 'link', size: 'icon' })).toContain('underline-offset-4');
    expect(buttonVariants({ variant: 'ghost', size: 'lg' })).toContain('h-10');
  });

  it('Input forwards ref, type and className', () => {
    const ref = createRef<HTMLInputElement>();
    render(<Input ref={ref} type="email" aria-label="Email" className="in" />);
    const input = screen.getByRole('textbox', { name: 'Email' });
    expect(input).toHaveAttribute('type', 'email');
    expect(input).toBe(ref.current);
    expect(input.className).toContain('in');
  });

  it('Label associates with a control and merges className', () => {
    render(
      <>
        <Label htmlFor="n" className="lbl">Name</Label>
        <input id="n" />
      </>
    );
    expect(screen.getByLabelText('Name')).toBeInTheDocument();
    expect(screen.getByText('Name').className).toContain('lbl');
  });

  it('Textarea forwards ref and props', () => {
    const ref = createRef<HTMLTextAreaElement>();
    render(<Textarea ref={ref} aria-label="Notes" className="ta" defaultValue="hi" />);
    expect(screen.getByRole('textbox', { name: 'Notes' })).toBe(ref.current);
    expect(ref.current?.className).toContain('ta');
  });

  it('Switch toggles checked state and supports sm size', async () => {
    const onCheckedChange = vi.fn();
    render(<Switch aria-label="Notify" size="sm" onCheckedChange={onCheckedChange} />);
    const sw = screen.getByRole('switch', { name: 'Notify' });
    expect(sw).toHaveAttribute('data-size', 'sm');
    expect(sw).not.toBeChecked();
    await userEvent.setup().click(sw);
    expect(onCheckedChange).toHaveBeenCalledWith(true, expect.anything());
  });

  it('Switch defaults to the default size', () => {
    render(<Switch aria-label="Default size" />);
    expect(screen.getByRole('switch', { name: 'Default size' })).toHaveAttribute('data-size', 'default');
  });

  it('RadioGroup selects an item by name and calls onValueChange', async () => {
    const onValueChange = vi.fn();
    render(
      <RadioGroup aria-label="Plan" defaultValue="a" onValueChange={onValueChange}>
        <RadioGroupItem value="a" aria-label="Plan A" />
        <RadioGroupItem value="b" aria-label="Plan B" className="rb" />
      </RadioGroup>
    );
    const a = screen.getByRole('radio', { name: 'Plan A' });
    const b = screen.getByRole('radio', { name: 'Plan B' });
    expect(a).toBeChecked();
    await userEvent.setup().click(b);
    expect(b).toBeChecked();
    expect(onValueChange).toHaveBeenCalledWith('b', expect.anything());
  });

  it('Toggle is uncontrolled by default and toggles data-state', async () => {
    const onPressedChange = vi.fn();
    const ref = createRef<HTMLButtonElement>();
    render(<Toggle ref={ref} aria-label="Bold" onPressedChange={onPressedChange} />);
    const btn = screen.getByRole('button', { name: 'Bold' });
    expect(btn).toHaveAttribute('data-state', 'off');
    await userEvent.setup().click(btn);
    expect(btn).toHaveAttribute('data-state', 'on');
    expect(onPressedChange).toHaveBeenLastCalledWith(true);
    expect(ref.current).toBe(btn);
  });

  it('Toggle controlled by pressed does not change its own state', async () => {
    const onPressedChange = vi.fn();
    render(<Toggle aria-label="Locked" pressed={true} onPressedChange={onPressedChange} variant="outline" size="lg" />);
    const btn = screen.getByRole('button', { name: 'Locked' });
    expect(btn).toHaveAttribute('data-state', 'on');
    await userEvent.setup().click(btn);
    expect(onPressedChange).toHaveBeenCalledWith(false);
    expect(btn).toHaveAttribute('data-state', 'on');
    expect(toggleVariants({ variant: 'outline', size: 'sm' })).toContain('h-8');
  });

  it('Slider reports changes and uses controlled value', async () => {
    const onValueChange = vi.fn();
    const ref = createRef<HTMLDivElement>();
    render(<Slider ref={ref} aria-label="Volume" min={0} max={10} defaultValue={[2]} onValueChange={onValueChange} className="sl" />);
    const input = screen.getByRole('slider') as HTMLInputElement;
    expect(input.value).toBe('2');
    expect(ref.current?.className).toContain('sl');
    fireEvent.change(input, { target: { value: '7' } });
    expect(onValueChange).toHaveBeenCalledWith([7]);
    expect(input.value).toBe('7');
  });

  it('Slider with a controlled value keeps the supplied number', () => {
    render(<Slider value={[30]} min={0} max={60} step={5} onValueChange={() => {}} />);
    const input = screen.getByRole('slider') as HTMLInputElement;
    expect(input.value).toBe('30');
    expect(input.step).toBe('5');
  });

  it('Accordion expands and collapses its panel', async () => {
    render(
      <Accordion>
        <AccordionItem value="one">
          <AccordionTrigger className="at">Section one</AccordionTrigger>
          <AccordionContent className="ac">Hidden body</AccordionContent>
        </AccordionItem>
      </Accordion>
    );
    const trigger = screen.getByRole('button', { name: /Section one/ });
    expect(trigger.className).toContain('at');
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    await userEvent.setup().click(trigger);
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    expect(await screen.findByText('Hidden body')).toBeInTheDocument();
  });

  it('Dialog opens from its trigger, shows title/description, and closes via the close button', async () => {
    const user = userEvent.setup();
    render(
      <Dialog>
        <DialogTrigger>Open dialog</DialogTrigger>
        <DialogContent className="dc">
          <DialogHeader>
            <DialogTitle>Delete item</DialogTitle>
            <DialogDescription>This cannot be undone</DialogDescription>
          </DialogHeader>
          <DialogFooter showCloseButton>
            <button type="button">Confirm</button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    );
    await user.click(screen.getByRole('button', { name: 'Open dialog' }));
    const dialog = await screen.findByRole('dialog', { name: 'Delete item' });
    expect(dialog.className).toContain('dc');
    expect(screen.getByText('This cannot be undone')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Confirm' })).toBeInTheDocument();
    await user.click(screen.getAllByRole('button', { name: 'Close' })[0]);
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('Dialog content without the built-in close button has no Close control', async () => {
    const user = userEvent.setup();
    render(
      <Dialog>
        <DialogTrigger>Go</DialogTrigger>
        <DialogContent showCloseButton={false}>
          <DialogTitle>Only title</DialogTitle>
          <DialogClose>Dismiss</DialogClose>
        </DialogContent>
      </Dialog>
    );
    await user.click(screen.getByRole('button', { name: 'Go' }));
    await screen.findByRole('dialog', { name: 'Only title' });
    expect(screen.queryByRole('button', { name: 'Close' })).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Dismiss' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('Tooltip shows its content on hover', async () => {
    const user = userEvent.setup();
    render(
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger>Hover me</TooltipTrigger>
          <TooltipContent side="bottom" sideOffset={2}>Helpful hint</TooltipContent>
        </Tooltip>
      </TooltipProvider>
    );
    await user.hover(screen.getByRole('button', { name: 'Hover me' }));
    expect(await screen.findByText('Helpful hint')).toBeInTheDocument();
  });

  it('Collapsible toggles the content through its trigger', async () => {
    const user = userEvent.setup();
    render(
      <Collapsible>
        <CollapsibleTrigger className="ct">More</CollapsibleTrigger>
        <CollapsibleContent className="cc">Extra details</CollapsibleContent>
      </Collapsible>
    );
    const trigger = screen.getByRole('button', { name: 'More' });
    expect(trigger).toHaveAttribute('data-state', 'closed');
    expect(screen.queryByText('Extra details')).toBeNull();
    await user.click(trigger);
    expect(trigger).toHaveAttribute('data-state', 'open');
    expect(screen.getByText('Extra details').className).toContain('cc');
    await user.click(trigger);
    expect(screen.queryByText('Extra details')).toBeNull();
  });

  it('CollapsibleTrigger with asChild clones its child and reports state', async () => {
    const user = userEvent.setup();
    render(
      <Collapsible>
        <CollapsibleTrigger asChild>
          <span role="button" tabIndex={0}>Expand span</span>
        </CollapsibleTrigger>
        <CollapsibleContent>Span content</CollapsibleContent>
      </Collapsible>
    );
    const span = screen.getByRole('button', { name: 'Expand span' });
    await user.click(span);
    expect(span).toHaveAttribute('data-state', 'open');
    expect(screen.getByText('Span content')).toBeInTheDocument();
  });

  it('Collapsible passes non-element children through unchanged', () => {
    render(
      <Collapsible>
        plain text
        <CollapsibleContent>Body</CollapsibleContent>
      </Collapsible>
    );
    expect(screen.getByText(/plain text/)).toBeInTheDocument();
  });

  it('Popover opens from its trigger, closes on outside click and when toggled', async () => {
    const user = userEvent.setup();
    render(
      <>
        <button type="button">Outside</button>
        <Popover>
          <PopoverTrigger>Open pop</PopoverTrigger>
          <PopoverContent align="end" side="top" className="pc">Popover body</PopoverContent>
        </Popover>
      </>
    );
    expect(screen.queryByText('Popover body')).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Open pop' }));
    const body = screen.getByText('Popover body');
    expect(body.className).toContain('pc');
    expect(body.className).toContain('right-0');
    expect(body.className).toContain('bottom-full');
    await user.click(screen.getByRole('button', { name: 'Outside' }));
    expect(screen.queryByText('Popover body')).toBeNull();
  });

  it('Popover stays open when the user clicks inside its content', async () => {
    const user = userEvent.setup();
    const onInner = vi.fn();
    render(
      <Popover>
        <PopoverTrigger>Open inner</PopoverTrigger>
        <PopoverContent>
          <button type="button" onClick={onInner}>Inner action</button>
        </PopoverContent>
      </Popover>
    );
    await user.click(screen.getByRole('button', { name: 'Open inner' }));
    await user.click(screen.getByRole('button', { name: 'Inner action' }));
    expect(onInner).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: 'Inner action' })).toBeInTheDocument();
  });

  it('Popover trigger toggles and content defaults to center/bottom alignment', async () => {
    const user = userEvent.setup();
    render(
      <Popover>
        <PopoverTrigger className="pt">Toggle pop</PopoverTrigger>
        <PopoverContent>Centered</PopoverContent>
      </Popover>
    );
    await user.click(screen.getByRole('button', { name: 'Toggle pop' }));
    const body = screen.getByText('Centered');
    expect(body.className).toContain('left-1/2');
    expect(body.className).toContain('top-full');
    expect(screen.getByText('Centered')).toBeInTheDocument();
  });

  it('PopoverTrigger asChild clones its child element', async () => {
    const user = userEvent.setup();
    render(
      <Popover>
        <PopoverTrigger asChild>
          <a href="#pp">Link pop</a>
        </PopoverTrigger>
        <PopoverContent side="left" align="start">Linked body</PopoverContent>
      </Popover>
    );
    await user.click(screen.getByRole('link', { name: 'Link pop' }));
    expect(screen.getByText('Linked body').className).toContain('right-full');
    expect(screen.getByText('Linked body').className).toContain('left-0');
  });

  it('Sheet opens with its trigger, renders header parts and closes via the close control', async () => {
    const user = userEvent.setup();
    render(
      <Sheet>
        <SheetTrigger>Open sheet</SheetTrigger>
        <SheetContent side="left" className="sc">
          <SheetHeader className="sh">
            <SheetTitle>Filters</SheetTitle>
            <SheetDescription>Narrow results</SheetDescription>
          </SheetHeader>
        </SheetContent>
      </Sheet>
    );
    expect(screen.queryByText('Filters')).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Open sheet' }));
    expect(screen.getByText('Filters').className).toContain('font-semibold');
    expect(screen.getByText('Narrow results').className).toContain('text-muted-foreground');
    expect(screen.getByText('Filters').closest('.sc')).not.toBeNull();
    await user.click(screen.getByRole('button', { name: 'Close' }));
    expect(screen.queryByText('Filters')).toBeNull();
  });

  it('Sheet closes when the overlay is clicked and SheetTrigger asChild works', async () => {
    const user = userEvent.setup();
    const { container } = render(
      <Sheet>
        <SheetTrigger asChild>
          <a href="#s">Sheet link</a>
        </SheetTrigger>
        <SheetContent>
          <SheetTitle>Right side</SheetTitle>
        </SheetContent>
      </Sheet>
    );
    await user.click(screen.getByRole('link', { name: 'Sheet link' }));
    expect(screen.getByText('Right side')).toBeInTheDocument();
    const overlay = container.ownerDocument.querySelector('.bg-foreground\\/60') as HTMLElement;
    await user.click(overlay);
    expect(screen.queryByText('Right side')).toBeNull();
  });
});

describe('form controls defaults and non-element children (coverage)', () => {
  it('Slider uses default range, step and starting value', () => {
    render(<Slider aria-label="Default slider" />);
    const input = screen.getByRole('slider') as HTMLInputElement;
    expect(input.min).toBe('0');
    expect(input.max).toBe('100');
    expect(input.step).toBe('1');
    expect(input.value).toBe('50');
  });

  it('Popover and Sheet render non-element children unchanged', () => {
    render(
      <>
        <Popover>
          text child
        </Popover>
        <Sheet>
          sheet text child
        </Sheet>
      </>
    );
    expect(screen.getByText('text child')).toBeInTheDocument();
    expect(screen.getByText('sheet text child')).toBeInTheDocument();
  });
});

describe('controlled slider change (coverage)', () => {
  it('reports changes without moving its own value when controlled', () => {
    const onValueChange = vi.fn();
    render(<Slider value={[30]} min={0} max={60} onValueChange={onValueChange} />);
    const input = screen.getByRole('slider') as HTMLInputElement;
    fireEvent.change(input, { target: { value: '45' } });
    expect(onValueChange).toHaveBeenCalledWith([45]);
    expect(input.value).toBe('30');
  });
});
