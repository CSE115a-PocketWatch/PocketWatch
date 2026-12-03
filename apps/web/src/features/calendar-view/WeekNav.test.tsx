import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import CalendarDashboard from './components/CalendarDashboard';
import WeekGrid from './components/WeekGrid';

// Wednesday, November 18, 2026 at noon, local time.
const NOW = new Date(2026, 10, 18, 12, 0);

describe('week-nav-1: navigate between weeks', () => {
  it('week-nav-1 starts on this week with no Today button', () => {
    render(<CalendarDashboard today={NOW} />);

    expect(screen.getByText('November 16-22, 2026')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Today' })).not.toBeInTheDocument();
  });

  it('week-nav-1 next week shows the following week and a Today button', async () => {
    const user = userEvent.setup();
    render(<CalendarDashboard today={NOW} />);

    await user.click(screen.getByRole('button', { name: 'Next week' }));

    expect(screen.getByText('November 23-29, 2026')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Today' })).toBeInTheDocument();
  });

  it('week-nav-1 previous week shows the week before', async () => {
    const user = userEvent.setup();
    render(<CalendarDashboard today={NOW} />);

    await user.click(screen.getByRole('button', { name: 'Previous week' }));

    expect(screen.getByText('November 9-15, 2026')).toBeInTheDocument();
  });

  it('week-nav-1 works across months', async () => {
    const user = userEvent.setup();
    render(<CalendarDashboard today={NOW} />);

    await user.click(screen.getByRole('button', { name: 'Next week' }));
    await user.click(screen.getByRole('button', { name: 'Next week' }));

    expect(screen.getByText('November 30 - December 6, 2026')).toBeInTheDocument();
  });

  it('week-nav-1 Today goes back to this week and hides the Today button', async () => {
    const user = userEvent.setup();
    render(<CalendarDashboard today={NOW} />);

    await user.click(screen.getByRole('button', { name: 'Next week' }));
    await user.click(screen.getByRole('button', { name: 'Next week' }));
    await user.click(screen.getByRole('button', { name: 'Today' }));

    expect(screen.getByText('November 16-22, 2026')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Today' })).not.toBeInTheDocument();
  });

  it('week-nav-1 loads busy times for the week on screen', async () => {
    const user = userEvent.setup();
    const loadBusyTimes = vi.fn(async () => []);
    render(<CalendarDashboard today={NOW} loadBusyTimes={loadBusyTimes} />);

    await user.click(screen.getByRole('button', { name: 'Next week' }));

    // The last request should start on Monday, November 23.
    const lastCall = loadBusyTimes.mock.calls.at(-1) as unknown[] | undefined;
    const lastFrom = lastCall?.[0];
    expect(new Date(lastFrom as unknown as string).getTime()).toBe(
      new Date(2026, 10, 23).getTime(),
    );
  });

  it('week-nav-1 shows a session only in the week it falls in', () => {
    const session = {
      title: 'Math 23B',
      start: new Date(2026, 10, 19, 14, 0).toISOString(),
      end: new Date(2026, 10, 19, 15, 0).toISOString(),
    };

    // This week: the session is drawn.
    const { unmount } = render(
      <WeekGrid weekStart={new Date(2026, 10, 16)} sessions={[session]} />,
    );
    expect(screen.getByText('Math 23B')).toBeInTheDocument();
    unmount();

    // Next week: the session is not drawn.
    render(<WeekGrid weekStart={new Date(2026, 10, 23)} sessions={[session]} />);
    expect(screen.queryByText('Math 23B')).not.toBeInTheDocument();
  });
});
