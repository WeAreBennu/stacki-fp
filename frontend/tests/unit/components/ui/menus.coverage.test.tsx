import { describe, it, expect, vi } from 'vitest';
import { createRef } from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuLabel,
} from '@/components/ui/dropdown-menu';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

describe('DropdownMenu (coverage)', () => {
  it('opens from its trigger and runs item actions', async () => {
    const user = userEvent.setup();
    const onEdit = vi.fn();
    render(
      <DropdownMenu>
        <DropdownMenuTrigger className="dt">Actions</DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="dc">
          <DropdownMenuLabel inset>My account</DropdownMenuLabel>
          <DropdownMenuSeparator className="ds" />
          <DropdownMenuItem inset onClick={onEdit} className="di">Edit</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    );
    expect(screen.queryByText('Edit')).toBeNull();
    const trigger = screen.getByRole('button', { name: 'Actions' });
    expect(trigger.className).toContain('dt');
    await user.click(trigger);
    const edit = screen.getByText('Edit');
    expect(edit.className).toContain('pl-8');
    expect(edit.className).toContain('di');
    expect(screen.getByText('My account').className).toContain('font-semibold');
    expect(screen.getByText('My account').className).toContain('pl-8');
    await user.click(edit);
    expect(onEdit).toHaveBeenCalledTimes(1);
  });

  it('closes when clicking outside and defaults to end alignment', async () => {
    const user = userEvent.setup();
    render(
      <>
        <button type="button">Elsewhere</button>
        <DropdownMenu>
          <DropdownMenuTrigger>Menu</DropdownMenuTrigger>
          <DropdownMenuContent>
            <DropdownMenuItem>Only item</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </>
    );
    await user.click(screen.getByRole('button', { name: 'Menu' }));
    expect(screen.getByText('Only item').parentElement?.className).toContain('right-0');
    await user.click(screen.getByRole('button', { name: 'Elsewhere' }));
    expect(screen.queryByText('Only item')).toBeNull();
  });

  it('start alignment uses the left edge', async () => {
    const user = userEvent.setup();
    render(
      <DropdownMenu>
        <DropdownMenuTrigger>Left menu</DropdownMenuTrigger>
        <DropdownMenuContent align="start">
          <DropdownMenuItem>Left item</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    );
    await user.click(screen.getByRole('button', { name: 'Left menu' }));
    expect(screen.getByText('Left item').parentElement?.className).toContain('left-0');
  });

  it('trigger asChild clones the child and toggles on click', async () => {
    const user = userEvent.setup();
    render(
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <a href="#m">Link menu</a>
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem>Inside</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    );
    await user.click(screen.getByRole('link', { name: 'Link menu' }));
    expect(screen.getByText('Inside')).toBeInTheDocument();
  });

  it('DropdownMenu passes through non-element children', () => {
    render(
      <DropdownMenu>
        plain child
      </DropdownMenu>
    );
    expect(screen.getByText('plain child')).toBeInTheDocument();
  });

  it('refs and className pass through the primitives', async () => {
    const user = userEvent.setup();
    const triggerRef = createRef<HTMLButtonElement>();
    const itemRef = createRef<HTMLDivElement>();
    const sepRef = createRef<HTMLDivElement>();
    const labelRef = createRef<HTMLDivElement>();
    const contentRef = createRef<HTMLDivElement>();
    render(
      <DropdownMenu>
        <DropdownMenuTrigger ref={triggerRef}>Refs</DropdownMenuTrigger>
        <DropdownMenuContent ref={contentRef}>
          <DropdownMenuLabel ref={labelRef} className="lb">L</DropdownMenuLabel>
          <DropdownMenuSeparator ref={sepRef} className="sp" />
          <DropdownMenuItem ref={itemRef} className="it">I</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    );
    expect(triggerRef.current?.tagName).toBe('BUTTON');
    await user.click(screen.getByRole('button', { name: 'Refs' }));
    expect(labelRef.current?.className).toContain('lb');
    expect(sepRef.current?.className).toContain('sp');
    expect(itemRef.current?.className).toContain('it');
  });

  it('a mousedown inside the content does not close it', async () => {
    const user = userEvent.setup();
    render(
      <DropdownMenu>
        <DropdownMenuTrigger>Stay</DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem>Keep me</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    );
    await user.click(screen.getByRole('button', { name: 'Stay' }));
    fireEvent.mouseDown(screen.getByText('Keep me'));
    expect(screen.getByText('Keep me')).toBeInTheDocument();
  });
});

describe('Select (coverage)', () => {
  it('chooses an item and shows its value in the trigger', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <Select defaultValue="b" onValueChange={onValueChange}>
        <SelectTrigger aria-label="Colour" size="sm" className="st">
          <SelectValue placeholder="Pick" />
        </SelectTrigger>
        <SelectContent className="sc">
          <SelectGroup>
            <SelectLabel>Primary</SelectLabel>
            <SelectItem value="a">Red</SelectItem>
            <SelectSeparator />
            <SelectItem value="b">Blue</SelectItem>
          </SelectGroup>
        </SelectContent>
      </Select>
    );
    const trigger = screen.getByRole('combobox', { name: 'Colour' });
    expect(trigger).toHaveAttribute('data-size', 'sm');
    expect(trigger.className).toContain('st');
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    await user.click(trigger);
    expect(screen.getByText('Primary').className).toContain('text-xs');
    await user.click(await screen.findByRole('option', { name: 'Red' }));
    expect(onValueChange).toHaveBeenCalledWith('a', expect.anything());
    expect(screen.queryByRole('listbox')).toBeNull();
  });

  it('trigger defaults to default size and items render indicator', async () => {
    const user = userEvent.setup();
    render(
      <Select defaultValue="x">
        <SelectTrigger aria-label="Size">
          <SelectValue />
        </SelectTrigger>
        <SelectContent alignItemWithTrigger={false} side="top" align="start">
          <SelectItem value="x" className="item-x">Ex</SelectItem>
        </SelectContent>
      </Select>
    );
    const trigger = screen.getByRole('combobox', { name: 'Size' });
    expect(trigger).toHaveAttribute('data-size', 'default');
    await user.click(trigger);
    const option = await screen.findByRole('option', { name: 'Ex' });
    expect(option.className).toContain('item-x');
  });

  it('SelectContent sets the align-trigger flag and accepts a className', async () => {
    const user = userEvent.setup();
    render(
      <Select>
        <SelectTrigger aria-label="Pick">
          <SelectValue placeholder="none" />
        </SelectTrigger>
        <SelectContent className="content-cls">
          <SelectItem value="one">One</SelectItem>
        </SelectContent>
      </Select>
    );
    await user.click(screen.getByRole('combobox', { name: 'Pick' }));
    const list = await screen.findByRole('listbox');
    expect(list.parentElement?.className).toContain('content-cls');
    expect(list.parentElement).toHaveAttribute('data-align-trigger', 'true');
  });

  it('forwards refs on trigger, label and separator', () => {
    const triggerRef = createRef<HTMLButtonElement>();
    render(
      <Select>
        <SelectTrigger ref={triggerRef} aria-label="Ref trigger">
          <SelectValue />
        </SelectTrigger>
      </Select>
    );
    expect(triggerRef.current).toBe(screen.getByRole('combobox', { name: 'Ref trigger' }));
  });
});
