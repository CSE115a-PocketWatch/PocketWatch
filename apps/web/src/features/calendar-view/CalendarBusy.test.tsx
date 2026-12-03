import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import DashboardPage from '../../app/dashboard/page';
import CalendarDashboard from './components/CalendarDashboard';
import { loadBusyTimes } from './calendar-api';
import { UnauthorizedError } from './schedule-api';
import type { BusyTime } from './types';

// Wednesday, November 18, 2026 at noon, local time. The grid shows November 16-22.
const NOW = new Date(2026, 10, 18, 12, 0);
const WEEK_START = new Date(2026, 10, 16);
const NEXT_WEEK_START = new Date(2026, 10, 23);
const HOUR_HEIGHT_PX = 48;

// An ISO time for a day in November 2026, in local time.
function novemberAt(day: number, hour: number, minute = 0) {
  return new Date(2026, 10, day, hour, minute).toISOString();
}

const TUESDAY_MEETING: BusyTime = { start: novemberAt(17, 13), end: novemberAt(17, 14) };
const THURSDAY_CLASS: BusyTime = { start: novemberAt(19, 9, 30), end: novemberAt(19, 11) };
// Friday 10 PM to Saturday 1 AM.
const LATE_SHIFT: BusyTime = { start: novemberAt(20, 22), end: novemberAt(21, 1) };

function jsonResponse(status: number, body: unknown = {}) {
  return { ok: status >= 200 && status < 300, status, json: async () => body } as Response;
}

describe('calendar-busy-ui-1: Google Calendar busy times on the week grid', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(NOW);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('calendar-busy-ui-1 loadBusyTimes requests the range with the session cookie and returns the busy times', async () => {
    const fetchMock = vi.fn<typeof fetch>(async () =>
      jsonResponse(200, { timeZone: 'America/Los_Angeles', busy: [TUESDAY_MEETING] }),
    );
    vi.stubGlobal('fetch', fetchMock);

    await expect(loadBusyTimes(WEEK_START, NEXT_WEEK_START)).resolves.toEqual([TUESDAY_MEETING]);

    expect(fetchMock).toHaveBeenCalledTimes(1);

    const [url, init] = fetchMock.mock.calls[0];
    const requested = new URL(String(url), 'http://localhost');

    expect(requested.pathname).toBe('/api/calendar/busy');
    expect(requested.searchParams.get('from')).toBe(WEEK_START.toISOString());
    expect(requested.searchParams.get('to')).toBe(NEXT_WEEK_START.toISOString());
    expect(init).toMatchObject({ credentials: 'include' });
  });

  it('calendar-busy-ui-1 loadBusyTimes rejects with UnauthorizedError on a 401', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => jsonResponse(401)),
    );

    await expect(loadBusyTimes(WEEK_START, NEXT_WEEK_START)).rejects.toBeInstanceOf(
      UnauthorizedError,
    );
  });

  it('calendar-busy-ui-1 requests busy times once, from Monday to the next Monday of the displayed week', async () => {
    const load = vi.fn(async () => []);
    render(<CalendarDashboard loadBusyTimes={load} />);

    await waitFor(() => expect(load).toHaveBeenCalledTimes(1));
    expect(load).toHaveBeenCalledWith(WEEK_START, NEXT_WEEK_START);
  });

  it('calendar-busy-ui-1 /dashboard loads busy times and shows them on the grid', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn<typeof fetch>(async (input) => {
        const url = String(input);

        if (url.startsWith('/api/assignments')) {
          return jsonResponse(200, []);
        }
        if (url.startsWith('/api/calendar/busy')) {
          return jsonResponse(200, { timeZone: 'America/Los_Angeles', busy: [TUESDAY_MEETING] });
        }
        return jsonResponse(404);
      }),
    );
    render(<DashboardPage />);

    expect(
      await screen.findByRole('article', { name: 'Busy: Tuesday 11/17: 1:00 PM - 2:00 PM' }),
    ).toBeInTheDocument();
  });

  it('calendar-busy-ui-1 draws each busy time as a Busy block in its day column at its start time and length', async () => {
    const load = vi.fn(async () => [TUESDAY_MEETING, THURSDAY_CLASS]);
    render(<CalendarDashboard loadBusyTimes={load} />);

    const tuesday = await screen.findByRole('article', {
      name: 'Busy: Tuesday 11/17: 1:00 PM - 2:00 PM',
    });
    const thursday = screen.getByRole('article', {
      name: 'Busy: Thursday 11/19: 9:30 AM - 11:00 AM',
    });

    expect(tuesday).toHaveTextContent('Busy');
    expect(tuesday.closest('[data-day]')).toHaveAttribute('data-day', 'Tue');
    expect(tuesday).toHaveStyle({
      top: `${13 * HOUR_HEIGHT_PX}px`,
      height: `${HOUR_HEIGHT_PX}px`,
    });
    expect(thursday.closest('[data-day]')).toHaveAttribute('data-day', 'Thu');
    expect(thursday).toHaveStyle({
      top: `${9.5 * HOUR_HEIGHT_PX}px`,
      height: `${1.5 * HOUR_HEIGHT_PX}px`,
    });
  });

  it('calendar-busy-ui-1 splits a busy time that crosses midnight into one block per day', async () => {
    const load = vi.fn(async () => [LATE_SHIFT]);
    render(<CalendarDashboard loadBusyTimes={load} />);

    const friday = await screen.findByRole('article', {
      name: 'Busy: Friday 11/20: 10:00 PM - 12:00 AM',
    });
    const saturday = screen.getByRole('article', {
      name: 'Busy: Saturday 11/21: 12:00 AM - 1:00 AM',
    });

    expect(friday.closest('[data-day]')).toHaveAttribute('data-day', 'Fri');
    expect(friday).toHaveStyle({
      top: `${22 * HOUR_HEIGHT_PX}px`,
      height: `${2 * HOUR_HEIGHT_PX}px`,
    });
    expect(saturday.closest('[data-day]')).toHaveAttribute('data-day', 'Sat');
    expect(saturday).toHaveStyle({ top: '0px', height: `${HOUR_HEIGHT_PX}px` });
  });

  it('calendar-busy-ui-1 shows busy blocks and suggested session blocks together after generating', async () => {
    const user = userEvent.setup();
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        jsonResponse(200, {
          timeZone: 'America/Los_Angeles',
          sessions: [
            {
              assignmentId: 'new-assignment',
              start: novemberAt(19, 15),
              end: novemberAt(19, 16),
              durationMinutes: 60,
            },
          ],
          unplaced: [],
        }),
      ),
    );
    const load = vi.fn(async () => [TUESDAY_MEETING]);
    render(<CalendarDashboard loadBusyTimes={load} />);

    await screen.findByRole('article', { name: 'Busy: Tuesday 11/17: 1:00 PM - 2:00 PM' });

    await user.click(screen.getByRole('button', { name: 'Add assignment' }));
    const dialog = screen.getByRole('dialog', { name: 'Add assignment' });
    await user.type(within(dialog).getByLabelText('Assignment name'), 'Essay draft');
    await user.type(within(dialog).getByLabelText('Due date'), '2026-11-25');
    await user.type(within(dialog).getByLabelText('Estimated time to complete (minutes)'), '60');
    await user.click(within(dialog).getByRole('button', { name: 'Generate work sessions' }));

    expect(
      await screen.findByRole('article', {
        name: 'Suggested session for Essay draft: Thursday 11/19: 3:00 PM - 4:00 PM',
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('article', { name: 'Busy: Tuesday 11/17: 1:00 PM - 2:00 PM' }),
    ).toBeInTheDocument();
  });

  it.each([
    ['a 401', new UnauthorizedError(), 'Sign in with Google to see your calendar.'],
    ['any other failure', new Error('Bad gateway'), "Couldn't load your Google Calendar."],
  ])(
    'calendar-busy-ui-1 shows a note and still renders the grid after %s',
    async (_, error, message) => {
      const load = vi.fn(async (): Promise<BusyTime[]> => {
        throw error;
      });
      render(<CalendarDashboard loadBusyTimes={load} />);

      expect(await screen.findByText(message)).toBeInTheDocument();
      expect(screen.getByRole('region', { name: 'Week calendar' })).toBeInTheDocument();
      expect(
        within(screen.getByRole('list', { name: 'Days of the week' })).getAllByRole('listitem'),
      ).toHaveLength(7);
      expect(screen.queryAllByRole('article')).toHaveLength(0);
    },
  );
});
