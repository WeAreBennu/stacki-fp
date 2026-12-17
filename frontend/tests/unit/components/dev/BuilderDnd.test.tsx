import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { axe } from 'vitest-axe';
import type { FormStep } from '@/lib/forms/types';
import { fieldDragId, stepDragId } from '@/lib/forms/reorder';

const useSortableMock = vi.fn();
const useDroppableMock = vi.fn();

vi.mock('@dnd-kit/sortable', () => ({
  useSortable: (...args: unknown[]) => useSortableMock(...args),
}));

vi.mock('@dnd-kit/core', () => ({
  useDroppable: (...args: unknown[]) => useDroppableMock(...args),
  closestCorners: vi.fn(),
  pointerWithin: vi.fn(),
}));

import { DragHandle } from '@/components/dev/DragHandle';
import { SortableItem } from '@/components/dev/SortableItem';
import { EmptyStepDropZone } from '@/components/dev/EmptyStepDropZone';
import { BuilderDragOverlay } from '@/components/dev/BuilderDragOverlay';

const steps: FormStep[] = [
  { id: 's1', title: 'General', fields: [{ id: 'f1', type: 'text', label: 'Customer' }] },
];

describe('Builder DnD components', () => {
  beforeEach(() => {
    useSortableMock.mockReset();
    useDroppableMock.mockReset();
    useSortableMock.mockReturnValue({
      active: null,
      attributes: { role: 'button', tabIndex: 0, 'aria-roledescription': 'sortable' },
      isDragging: false,
      isOver: false,
      listeners: {},
      setActivatorNodeRef: vi.fn(),
      setNodeRef: vi.fn(),
      transform: null,
      transition: undefined,
    });
    useDroppableMock.mockReturnValue({
      isOver: false,
      setNodeRef: vi.fn(),
    });
  });

  it('renders DragHandle as an accessible button with decorative icon', async () => {
    const { container } = render(<DragHandle label="Drag step 1" />);
    const button = screen.getByRole('button', { name: 'Drag step 1' });
    expect(button).toHaveAttribute('type', 'button');
    expect(button).toHaveClass('touch-none', 'cursor-grab', 'max-sm:min-h-11', 'max-sm:min-w-11');
    expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
    const results = await axe(container);
    expect(results.violations).toEqual([]);
  });

  it('applies dragging and drop-target styling in SortableItem', () => {
    const { container, rerender } = render(
      <SortableItem id="step:s1" handleLabel="Drag step 1" highlightOnOver>
        {(handle) => (
          <div>
            {handle}
            <span>Body</span>
          </div>
        )}
      </SortableItem>,
    );
    const wrapper = container.firstElementChild as HTMLElement;
    expect(wrapper).toHaveClass('motion-reduce:transition-none!');
    expect(wrapper).not.toHaveClass('opacity-50');
    expect(wrapper).not.toHaveClass('ring-2');

    useSortableMock.mockReturnValue({
      active: { id: 'field:s1:f1' },
      attributes: {},
      isDragging: true,
      isOver: true,
      listeners: {},
      setActivatorNodeRef: vi.fn(),
      setNodeRef: vi.fn(),
      transform: { x: 0, y: 12, scaleX: 1, scaleY: 1 },
      transition: 'transform 200ms ease',
    });

    rerender(
      <SortableItem id="step:s1" handleLabel="Drag step 1" highlightOnOver>
        {(handle) => <div>{handle}</div>}
      </SortableItem>,
    );
    expect(wrapper).toHaveClass('opacity-50', 'ring-2');
    expect(wrapper.style.transform).toBe('translate3d(0px, 12px, 0)');
  });

  it('highlights EmptyStepDropZone when a dragged item is over it', () => {
    const { rerender } = render(<EmptyStepDropZone stepId="s1" />);
    const zone = screen.getByText(/No fields yet/);
    expect(zone).toHaveClass('border-input');

    useDroppableMock.mockReturnValue({ isOver: true, setNodeRef: vi.fn() });
    rerender(<EmptyStepDropZone stepId="s1" />);
    expect(zone).toHaveClass('border-primary', 'bg-accent');
  });

  it('renders BuilderDragOverlay for steps and fields and nothing for unknown ids', () => {
    const { container, rerender } = render(<BuilderDragOverlay steps={steps} activeId={stepDragId('s1')} />);
    expect(screen.getByText('Step 1')).toBeInTheDocument();
    expect(screen.getByText('General')).toBeInTheDocument();

    rerender(<BuilderDragOverlay steps={steps} activeId={fieldDragId('s1', 'f1')} />);
    expect(screen.getByText('Field 1')).toBeInTheDocument();
    expect(screen.getByText('Customer')).toBeInTheDocument();

    rerender(<BuilderDragOverlay steps={steps} activeId="missing" />);
    expect(container).toBeEmptyDOMElement();
  });
});
