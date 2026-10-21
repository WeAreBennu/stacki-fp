import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Calendar, CalendarDayButton } from '@/components/ui/calendar';

const JAN_2026 = new Date(2026, 0, 15);

describe('Calendar (coverage)', () => {
  it('renders the month and selects a day in single mode', async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    render(
      <Calendar
        mode="single"
        defaultMonth={JAN_2026}
        selected={JAN_2026}
        onSelect={onSelect}
        className="cal"
      />
    );
    expect(screen.getByText('January 2026')).toBeInTheDocument();
    const day = screen.getByRole('gridcell', { name: '20' }).querySelector('button') as HTMLButtonElement;
    await user.click(day);
    expect(onSelect).toHaveBeenCalled();
  });

  it('moves between months with the navigation buttons', async () => {
    const user = userEvent.setup();
    render(<Calendar mode="single" defaultMonth={JAN_2026} />);
    await user.click(screen.getByRole('button', { name: /next/i }));
    expect(screen.getByText('February 2026')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /previous/i }));
    expect(screen.getByText('January 2026')).toBeInTheDocument();
  });

  it('uses dropdown caption layout and the day button marks selection state', () => {
    render(
      <Calendar
        mode="single"
        defaultMonth={JAN_2026}
        selected={JAN_2026}
        captionLayout="dropdown"
        buttonVariant="outline"
        showWeekNumber
      />
    );
    const selectedDay = screen.getByRole('gridcell', { name: '15' }).querySelector('button') as HTMLButtonElement;
    expect(selectedDay).toHaveAttribute('data-selected-single', 'true');
    expect(selectedDay).toHaveAttribute('data-day');
    expect(screen.getByRole('combobox', { name: /month/i })).toBeInTheDocument();
  });

  it('range mode marks range buttons and accepts custom classNames and components', () => {
    render(
      <Calendar
        mode="range"
        defaultMonth={JAN_2026}
        selected={{ from: new Date(2026, 0, 10), to: new Date(2026, 0, 12) }}
        classNames={{ today: 'custom-today' }}
        formatters={{ formatWeekdayName: (d) => d.toLocaleString('en', { weekday: 'short' }) }}
        showOutsideDays={false}
        locale={undefined}
      />
    );
    const start = screen.getByRole('gridcell', { name: '10' }).querySelector('button') as HTMLButtonElement;
    expect(start).toHaveAttribute('data-range-start', 'true');
    const middle = screen.getByRole('gridcell', { name: '11' }).querySelector('button') as HTMLButtonElement;
    expect(middle).toHaveAttribute('data-range-middle', 'true');
    expect(middle).toHaveAttribute('data-selected-single', 'false');
  });

  it('CalendarDayButton can be rendered directly', () => {
    const day = {
      date: new Date(2026, 0, 3),
      isToday: false,
      outside: false,
      displayMonth: new Date(2026, 0, 1),
    } as unknown as Parameters<typeof CalendarDayButton>[0]['day'];
    render(
      <CalendarDayButton
        day={day}
        modifiers={{ focused: true, selected: true, range_start: true, range_end: false, range_middle: false } as never}
        className="cdb"
        locale={{ code: 'en-US' } as never}
      >
        3
      </CalendarDayButton>
    );
    const btn = screen.getByRole('button', { name: '3' });
    // NOTE: CalendarDayButton never passes its ref to Button, so focus is not moved (see report).
    expect(btn).toHaveAttribute('data-range-start', 'true');
    expect(btn).toHaveAttribute('data-selected-single', 'false');
    expect(btn.className).toContain('cdb');
  });
});
