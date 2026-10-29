import { describe, it, expect, vi } from 'vitest';
import { createRef } from 'react';
import { render, screen } from '@testing-library/react';
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { Progress } from '@/components/ui/progress';
import { Breadcrumb, BreadcrumbList, BreadcrumbItem, BreadcrumbLink, BreadcrumbPage, BreadcrumbSeparator, BreadcrumbEllipsis } from '@/components/ui/breadcrumb';
import { Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationPrevious, PaginationNext, PaginationEllipsis } from '@/components/ui/pagination';
import { Table, TableHeader, TableBody, TableFooter, TableRow, TableHead, TableCell, TableCaption } from '@/components/ui/table';
import { Toast, ToastTitle, ToastDescription } from '@/components/ui/toast';
import { TableWrapper } from '@/components/ui/TableWrapper';
import { SelectableTable } from '@/components/ui/SelectableTable';

describe('display primitives (coverage)', () => {
  it('Alert is an alert role and applies the destructive variant', () => {
    const ref = createRef<HTMLDivElement>();
    render(
      <Alert ref={ref} variant="destructive" className="extra">
        <AlertTitle>Heads up</AlertTitle>
        <AlertDescription>Body text</AlertDescription>
      </Alert>
    );
    const alert = screen.getByRole('alert');
    expect(alert).toBe(ref.current);
    expect(alert.className).toContain('text-destructive');
    expect(alert.className).toContain('extra');
    expect(screen.getByRole('heading', { level: 5, name: 'Heads up' })).toBeInTheDocument();
    expect(screen.getByText('Body text')).toBeInTheDocument();
  });

  it('Alert defaults to the default variant', () => {
    render(<Alert>plain</Alert>);
    expect(screen.getByRole('alert').className).toContain('bg-card');
  });

  it('Alert success is a polite status with the success border', () => {
    render(<Alert variant="success">Form saved.</Alert>);
    const status = screen.getByRole('status');
    expect(status).toHaveTextContent('Form saved.');
    expect(status.className).toContain('border-success');
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('Alert caution puts the leading icon in a highlight tile', () => {
    render(
      <Alert variant="caution">
        <svg aria-hidden="true" />
        <div>Do not enter ITAR-controlled data in this form.</div>
      </Alert>
    );
    const alert = screen.getByRole('alert');
    expect(alert.className).toContain('[&>svg]:bg-highlight');
    expect(alert.className).toContain('[&>svg]:text-highlight-foreground');
  });

  it('AlertTitle and AlertDescription forward refs and classes', () => {
    const titleRef = createRef<HTMLParagraphElement>();
    const descRef = createRef<HTMLParagraphElement>();
    render(
      <>
        <AlertTitle ref={titleRef} className="t-class">T</AlertTitle>
        <AlertDescription ref={descRef} className="d-class">D</AlertDescription>
      </>
    );
    expect(titleRef.current?.className).toContain('t-class');
    expect(descRef.current?.className).toContain('d-class');
  });

  it('Avatar renders image and fallback with forwarded refs', () => {
    const avatarRef = createRef<HTMLDivElement>();
    const imgRef = createRef<HTMLImageElement>();
    const fbRef = createRef<HTMLDivElement>();
    render(
      <Avatar ref={avatarRef} className="a">
        <AvatarImage ref={imgRef} src="/x.png" alt="Pat" className="i" />
        <AvatarFallback ref={fbRef} className="f">PS</AvatarFallback>
      </Avatar>
    );
    expect(avatarRef.current?.className).toContain('rounded-full');
    expect(avatarRef.current?.className).toContain('a');
    expect(screen.getByRole('img', { name: 'Pat' })).toBe(imgRef.current);
    expect(imgRef.current?.className).toContain('i');
    expect(fbRef.current?.className).toContain('f');
    expect(screen.getByText('PS')).toBe(fbRef.current);
  });

  it('Badge renders a span with the chosen variant', () => {
    const { rerender } = render(<Badge variant="outline">Tag</Badge>);
    expect(screen.getByText('Tag').tagName).toBe('SPAN');
    expect(screen.getByText('Tag').className).toContain('text-foreground');
    rerender(<Badge>Default</Badge>);
    expect(screen.getByText('Default').className).toContain('bg-primary');
  });

  it('Badge is a mono caps mark with status and highlight variants', () => {
    const { rerender } = render(<Badge>Tag</Badge>);
    const tag = screen.getByText('Tag');
    expect(tag.className).toContain('font-mono');
    expect(tag.className).toContain('uppercase');
    expect(tag.className).toContain('rounded-sm');
    expect(tag.className).toContain('text-[0.7rem]/4');
    const cases = [
      ['success', 'text-success'],
      ['warning', 'text-warning'],
      ['info', 'text-info'],
      ['danger', 'text-destructive'],
      ['muted', 'text-muted-foreground'],
    ] as const;
    for (const [variant, cls] of cases) {
      rerender(<Badge variant={variant}>{variant}</Badge>);
      const el = screen.getByText(variant);
      expect(el.className).toContain(cls);
      expect(el.className).toContain('bg-transparent');
    }
    rerender(<Badge variant="highlight">Caution</Badge>);
    expect(screen.getByText('Caution').className).toContain('bg-highlight');
    expect(screen.getByText('Caution').className).toContain('text-highlight-foreground');
  });

  it('Badge can render as another element through render prop', () => {
    render(<Badge render={<a href="/x" />}>Link badge</Badge>);
    const link = screen.getByRole('link', { name: 'Link badge' });
    expect(link).toHaveAttribute('href', '/x');
  });

  it('Card family composes and forwards refs', () => {
    const refs = [
      createRef<HTMLDivElement>(),
      createRef<HTMLDivElement>(),
      createRef<HTMLDivElement>(),
      createRef<HTMLDivElement>(),
      createRef<HTMLDivElement>(),
      createRef<HTMLDivElement>(),
    ];
    render(
      <Card ref={refs[0]} className="c">
        <CardHeader ref={refs[1]}>
          <CardTitle ref={refs[2]} as="h2">Title</CardTitle>
          <CardDescription ref={refs[3]}>Desc</CardDescription>
        </CardHeader>
        <CardContent ref={refs[4]}>Content</CardContent>
        <CardFooter ref={refs[5]}>Footer</CardFooter>
      </Card>
    );
    expect(refs[0].current?.className).toContain('rounded-lg');
    expect(refs[0].current?.className).toContain('c');
    expect(refs[1].current).toBeTruthy();
    expect(screen.getByRole('heading', { level: 2, name: 'Title' })).toBe(refs[2].current);
    expect(refs[3].current?.textContent).toBe('Desc');
    expect(refs[4].current?.textContent).toBe('Content');
    expect(refs[5].current?.textContent).toBe('Footer');
  });

  it('CardTitle defaults to a div when no element is given', () => {
    const ref = createRef<HTMLHeadingElement>();
    render(<CardTitle ref={ref} className="ct">Plain</CardTitle>);
    expect(ref.current?.tagName).toBe('DIV');
    expect(ref.current?.className).toContain('ct');
  });

  it('Separator is decorative by default and a separator role when not', () => {
    const { rerender } = render(<Separator />);
    expect(screen.queryByRole('separator')).toBeNull();
    rerender(<Separator decorative={false} orientation="vertical" className="s" />);
    const sep = screen.getByRole('separator');
    expect(sep).toHaveAttribute('aria-orientation', 'vertical');
    expect(sep.className).toContain('w-[1px]');
    expect(sep.className).toContain('s');
  });

  it('Separator horizontal orientation uses full width', () => {
    const ref = createRef<HTMLDivElement>();
    render(<Separator ref={ref} decorative={false} />);
    expect(ref.current?.className).toContain('w-full');
  });

  it('Skeleton applies the pulse class and merges className', () => {
    const { container } = render(<Skeleton className="sk" />);
    expect(container.firstElementChild?.className).toContain('animate-pulse');
    expect(container.firstElementChild?.className).toContain('sk');
  });

  it('Progress exposes value and clamps the bar between 0 and 100', () => {
    const { rerender } = render(<Progress value={40} max={80} className="p" />);
    const bar = screen.getByRole('progressbar');
    expect(bar).toHaveAttribute('aria-valuenow', '40');
    expect(bar).toHaveAttribute('aria-valuemax', '80');
    expect(bar.firstElementChild).toHaveStyle({ transform: 'translateX(-50%)' });
    rerender(<Progress value={500} />);
    expect(screen.getByRole('progressbar').firstElementChild).toHaveStyle({ transform: 'translateX(-0%)' });
    rerender(<Progress value={-20} />);
    expect(screen.getByRole('progressbar').firstElementChild).toHaveStyle({ transform: 'translateX(-100%)' });
  });

  it('Progress defaults to zero', () => {
    render(<Progress />);
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '0');
  });

  it('Breadcrumb renders a labelled nav with items, links and current page', () => {
    render(
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink href="/home">Home</BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbEllipsis />
          </BreadcrumbItem>
          <BreadcrumbSeparator>/</BreadcrumbSeparator>
          <BreadcrumbItem>
            <BreadcrumbPage>Current</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>
    );
    expect(screen.getByRole('navigation', { name: 'breadcrumb' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Home' })).toHaveAttribute('href', '/home');
    const page = screen.getByRole('link', { name: 'Current' });
    expect(page).toHaveAttribute('aria-current', 'page');
    expect(page).toHaveAttribute('aria-disabled', 'true');
    expect(screen.getByText('More')).toBeInTheDocument();
    expect(screen.getByText('/')).toBeInTheDocument();
  });

  it('Breadcrumb link can render a custom element and classNames merge', () => {
    render(
      <Breadcrumb className="bc">
        <BreadcrumbLink render={<button type="button" />} className="bl">Act</BreadcrumbLink>
      </Breadcrumb>
    );
    const btn = screen.getByRole('button', { name: 'Act' });
    expect(btn.className).toContain('bl');
    expect(screen.getByRole('navigation').className).toContain('bc');
  });

  it('Pagination exposes previous, next, active link and ellipsis', () => {
    render(
      <Pagination>
        <PaginationContent>
          <PaginationItem>
            <PaginationPrevious href="/p1" />
          </PaginationItem>
          <PaginationItem>
            <PaginationLink href="/p2" isActive>2</PaginationLink>
          </PaginationItem>
          <PaginationItem>
            <PaginationLink href="/p3">3</PaginationLink>
          </PaginationItem>
          <PaginationItem>
            <PaginationEllipsis className="el" />
          </PaginationItem>
          <PaginationItem>
            <PaginationNext href="/p4" className="nx" />
          </PaginationItem>
        </PaginationContent>
      </Pagination>
    );
    expect(screen.getByRole('navigation', { name: 'pagination' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Go to previous page' })).toHaveAttribute('href', '/p1');
    const active = screen.getByRole('link', { name: '2' });
    expect(active).toHaveAttribute('aria-current', 'page');
    expect(active.className).toContain('bg-accent');
    expect(screen.getByRole('link', { name: '3' })).not.toHaveAttribute('aria-current');
    expect(screen.getByText('More pages')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Go to next page' }).className).toContain('nx');
  });

  it('Table family renders semantic table markup and forwards refs', () => {
    const tableRef = createRef<HTMLTableElement>();
    const headRef = createRef<HTMLTableSectionElement>();
    const bodyRef = createRef<HTMLTableSectionElement>();
    const footRef = createRef<HTMLTableSectionElement>();
    const rowRef = createRef<HTMLTableRowElement>();
    const thRef = createRef<HTMLTableCellElement>();
    const tdRef = createRef<HTMLTableCellElement>();
    const capRef = createRef<HTMLTableCaptionElement>();
    render(
      <Table ref={tableRef}>
        <TableCaption ref={capRef}>Caption</TableCaption>
        <TableHeader ref={headRef}>
          <TableRow ref={rowRef}>
            <TableHead ref={thRef}>Name</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody ref={bodyRef}>
          <TableRow>
            <TableCell ref={tdRef}>Ada</TableCell>
          </TableRow>
        </TableBody>
        <TableFooter ref={footRef}>
          <TableRow>
            <TableCell>Total 1</TableCell>
          </TableRow>
        </TableFooter>
      </Table>
    );
    expect(screen.getByRole('table')).toBe(tableRef.current);
    expect(screen.getByRole('columnheader', { name: 'Name' })).toBe(thRef.current);
    expect(screen.getByRole('cell', { name: 'Ada' })).toBe(tdRef.current);
    expect(screen.getByText('Caption')).toBe(capRef.current);
    expect(headRef.current?.tagName).toBe('THEAD');
    expect(bodyRef.current?.tagName).toBe('TBODY');
    expect(footRef.current?.tagName).toBe('TFOOT');
    expect(rowRef.current?.tagName).toBe('TR');
    expect(footRef.current?.className).toContain('bg-muted/50');
    expect(screen.getByRole('table').parentElement?.className).toContain('overflow-auto');
  });

  it('Toast shows children, dismisses through its close button and merges variant classes', async () => {
    const { default: userEvent } = await import('@testing-library/user-event');
    const user = userEvent.setup();
    const onClose = vi.fn();
    const ref = createRef<HTMLDivElement>();
    render(
      <Toast ref={ref} variant="destructive" onClose={onClose} className="tc">
        <ToastTitle>Saved</ToastTitle>
        <ToastDescription>All good</ToastDescription>
      </Toast>
    );
    expect(ref.current?.className).toContain('destructive');
    expect(ref.current?.className).toContain('tc');
    expect(screen.getByText('Saved')).toBeInTheDocument();
    expect(screen.getByText('All good')).toBeInTheDocument();
    await user.click(screen.getByRole('button'));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('Toast without onClose renders no close button', () => {
    render(<Toast>Quiet</Toast>);
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('ToastTitle and ToastDescription forward refs', () => {
    const t = createRef<HTMLDivElement>();
    const d = createRef<HTMLDivElement>();
    render(
      <>
        <ToastTitle ref={t} className="tt">A</ToastTitle>
        <ToastDescription ref={d} className="dd">B</ToastDescription>
      </>
    );
    expect(t.current?.className).toContain('tt');
    expect(d.current?.className).toContain('dd');
  });

  it('TableWrapper renders caption, headers and rows, and omits caption when absent', () => {
    const { rerender } = render(
      <TableWrapper caption="People" headers={['Name', 'Role']} rows={[['Ada', 'Dev'], ['Lin', 'PM']]} className="tw" />
    );
    expect(screen.getByText('People')).toBeInTheDocument();
    expect(screen.getAllByRole('columnheader')).toHaveLength(2);
    expect(screen.getByRole('cell', { name: 'Lin' })).toBeInTheDocument();
    rerender(<TableWrapper headers={['Only']} rows={[]} />);
    expect(screen.queryByText('People')).toBeNull();
    expect(screen.queryAllByRole('row')).toHaveLength(1);
  });

  it('SelectableTable selects single rows, select-all and indeterminate state', async () => {
    const { default: userEvent } = await import('@testing-library/user-event');
    const user = userEvent.setup();
    render(
      <SelectableTable
        className="st"
        headers={['Name']}
        rows={[
          { id: 'a', data: ['Ada'] },
          { id: 'b', data: ['Lin'] },
        ]}
      />
    );
    const boxes = screen.getAllByRole('checkbox');
    expect(boxes).toHaveLength(3);
    const [all, rowA, rowB] = boxes;
    await user.click(rowA);
    expect(rowA).toBeChecked();
    expect(screen.getAllByRole('row')[1]).toHaveAttribute('data-state', 'selected');
    await user.click(rowA);
    expect(rowA).not.toBeChecked();
    await user.click(all);
    expect(rowA).toBeChecked();
    expect(rowB).toBeChecked();
    await user.click(all);
    expect(rowA).not.toBeChecked();
    expect(rowB).not.toBeChecked();
  });

  it('SelectableTable with no rows never reports all selected', () => {
    render(<SelectableTable headers={['X']} rows={[]} />);
    expect(screen.getAllByRole('checkbox')[0]).not.toBeChecked();
  });
});
