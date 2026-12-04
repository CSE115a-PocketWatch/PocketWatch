import { afterEach, beforeEach, describe, expect, it, vi, type Mock } from 'vitest';
import { act, render, screen, within } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import CalendarDashboard from './components/CalendarDashboard';

// Wednesday, November 18, 2026 at noon, local time. The grid shows November 16-22.
const NOW = new Date(2026, 10, 18, 12, 0);
const HOUR_HEIGHT_PX = 48;

const NO_FREE_TIME_ERROR =
  "No study sessions fit before this due date. Adjust Preferences or Google Calendar availability, then try again.";
const SIGN_IN_ERROR = 'Sign in with Google to generate work sessions.';
const GENERATE_ERROR = "Couldn't generate work sessions. Please try again.";

// An ISO time for a day in November 2026, in local time.
function novemberAt(day: number, hour: number, minute = 0) {
  return new Date(2026, 10, day, hour, minute).toISOString();
}

function placedSession(day: number, start: [number, number], end: [number, number]) {
  return {
    assignmentId: 'new-assignment',
    start: novemberAt(day, ...start),
    end: novemberAt(day, ...end),
    durationMinutes: (end[0] - start[0]) * 60 + (end[1] - start[1]),
  };
}

// Out of order, to check that the banner sorts them.
const GENERATED_SESSIONS = [
  placedSession(20, [15, 0], [17, 0]),
  placedSession(19, [13, 30], [14, 30]),
  // Monday, November 23 is next week: listed in the banner but not drawn on the grid.
  placedSession(23, [10, 0], [11, 0]),
];

function jsonResponse(status: number, body: unknown = {}) {
  return { ok: status >= 200 && status < 300, status, json: async () => body } as Response;
}

function scheduleResponse(sessions = GENERATED_SESSIONS) {
  return jsonResponse(200, { timeZone: 'America/Los_Angeles', sessions, unplaced: [] });
}

async function submitAssignment(
  user: UserEvent,
  { title = 'Essay draft', date = '2026-11-25', minutes = '180' } = {},
) {
  await user.click(screen.getByRole('button', { name: 'Add assignment' }));

  const dialog = screen.getByRole('dialog', { name: 'Add assignment' });

  await user.type(within(dialog).getByLabelText('Assignment name'), title);
  if (date) {
    await user.type(within(dialog).getByLabelText('Due date'), date);
  }
  await user.type(within(dialog).getByLabelText('Estimated time to complete (minutes)'), minutes);
  await user.click(within(dialog).getByRole('button', { name: 'Generate work sessions' }));

  return dialog;
}

function getBannerItems() {
  return within(screen.getByRole('region', { name: 'Suggested work sessions' }))
    .getAllByRole('listitem')
    .map((item) => item.textContent);
}

describe('generate-plan-ui-1: suggested work sessions', () => {
  let fetchMock: Mock<typeof fetch>;

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(NOW);
    fetchMock = vi.fn<typeof fetch>(async () => scheduleResponse());
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("generate-plan-ui-1 sends one generate request with the new assignment's deadline and estimate", async () => {
    const user = userEvent.setup();
    render(<CalendarDashboard />);

    await submitAssignment(user);

    expect(fetchMock).toHaveBeenCalledTimes(1);

    const [url, init] = fetchMock.mock.calls[0];

    expect(url).toBe('/api/schedule/generate');
    expect(init).toMatchObject({ method: 'POST', credentials: 'include' });
    expect(JSON.parse(init?.body as string)).toEqual({
      assignments: [
        {
          id: expect.any(String),
          title: 'Essay draft',
          deadline: new Date(2026, 10, 25, 23, 59).toISOString(),
          estimatedMinutes: 180,
        },
      ],
    });
  });

  it('generate-plan-ui-1 does not send a request when the form is invalid', async () => {
    const user = userEvent.setup();
    render(<CalendarDashboard />);

    const dialog = await submitAssignment(user, { date: '' });

    expect(within(dialog).getByRole('alert')).toHaveTextContent(
      'Due date and time are required.',
    );
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('generate-plan-ui-1 disables Generate work sessions while the request is in progress', async () => {
    const user = userEvent.setup();
    let respond: (response: Response) => void = () => {};
    fetchMock.mockImplementation(
      () =>
        new Promise<Response>((resolve) => {
          respond = resolve;
        }),
    );
    render(<CalendarDashboard />);

    const dialog = await submitAssignment(user);

    expect(within(dialog).getByRole('button', { name: 'Generate work sessions' })).toBeDisabled();

    await act(async () => respond(scheduleResponse()));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('generate-plan-ui-1 closes the dialog, adds the assignment, and lists every session earliest first', async () => {
    const user = userEvent.setup();
    const onCreateAssignment = vi.fn();
    render(<CalendarDashboard onCreateAssignment={onCreateAssignment} />);

    await submitAssignment(user);

    expect(await screen.findByRole('region', { name: 'Suggested work sessions' })).toBeVisible();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(onCreateAssignment).toHaveBeenCalledTimes(1);
    expect(
      within(screen.getByRole('list', { name: 'Upcoming Tasks' })).getByText('Essay draft'),
    ).toBeInTheDocument();
    expect(getBannerItems()).toEqual([
      'Essay draft: Thursday 11/19: 1:30 PM - 2:30 PM',
      'Essay draft: Friday 11/20: 3:00 PM - 5:00 PM',
      'Essay draft: Monday 11/23: 10:00 AM - 11:00 AM',
    ]);
    expect(screen.queryByText('November 16-22, 2026')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Edit View' })).not.toBeInTheDocument();
  });

  it('generate-plan-ui-1 draws each session in this week in its day column at its start time and length', async () => {
    const user = userEvent.setup();
    render(<CalendarDashboard />);

    await submitAssignment(user);

    const thursday = await screen.findByRole('article', {
      name: 'Suggested session for Essay draft: Thursday 11/19: 1:30 PM - 2:30 PM',
    });
    const friday = screen.getByRole('article', {
      name: 'Suggested session for Essay draft: Friday 11/20: 3:00 PM - 5:00 PM',
    });

    expect(thursday.closest('[data-day]')).toHaveAttribute('data-day', 'Thu');
    expect(thursday).toHaveStyle({
      top: `${13.5 * HOUR_HEIGHT_PX}px`,
      height: `${HOUR_HEIGHT_PX}px`,
    });
    expect(friday.closest('[data-day]')).toHaveAttribute('data-day', 'Fri');
    expect(friday).toHaveStyle({
      top: `${15 * HOUR_HEIGHT_PX}px`,
      height: `${2 * HOUR_HEIGHT_PX}px`,
    });
    // The Monday, November 23 session is next week, so it isn't drawn.
    expect(screen.getAllByRole('article')).toHaveLength(2);
  });

  it('generate-plan-ui-1 keeps the form open and adds nothing when no sessions fit', async () => {
    const user = userEvent.setup();
    const onCreateAssignment = vi.fn();
    fetchMock.mockResolvedValue(scheduleResponse([]));
    render(<CalendarDashboard onCreateAssignment={onCreateAssignment} />);

    const dialog = await submitAssignment(user);

    expect(await within(dialog).findByRole('alert')).toHaveTextContent(NO_FREE_TIME_ERROR);
    expect(screen.getByRole('dialog', { name: 'Add assignment' })).toBeInTheDocument();
    expect(onCreateAssignment).not.toHaveBeenCalled();
    expect(screen.getByText('No upcoming tasks')).toBeInTheDocument();
    expect(
      screen.queryByRole('region', { name: 'Suggested work sessions' }),
    ).not.toBeInTheDocument();
  });

  it.each([
    ['a 401 response', () => Promise.resolve(jsonResponse(401)), SIGN_IN_ERROR],
    ['a 502 response', () => Promise.resolve(jsonResponse(502)), GENERATE_ERROR],
    ['a network error', () => Promise.reject(new TypeError('Failed to fetch')), GENERATE_ERROR],
  ])(
    'generate-plan-ui-1 keeps the form open and adds nothing after %s',
    async (_, respond: () => Promise<Response>, message) => {
      const user = userEvent.setup();
      const onCreateAssignment = vi.fn();
      fetchMock.mockImplementation(respond);
      render(<CalendarDashboard onCreateAssignment={onCreateAssignment} />);

      const dialog = await submitAssignment(user);

      expect(await within(dialog).findByRole('alert')).toHaveTextContent(message);
      expect(screen.getByRole('dialog', { name: 'Add assignment' })).toBeInTheDocument();
      expect(onCreateAssignment).not.toHaveBeenCalled();
      expect(screen.getByText('No upcoming tasks')).toBeInTheDocument();
    },
  );

  it('generate-plan-ui-1 Try another time hides the banner and session blocks and shows the week label again', async () => {
    const user = userEvent.setup();
    render(<CalendarDashboard />);

    await submitAssignment(user);

    const banner = await screen.findByRole('region', { name: 'Suggested work sessions' });
    await user.click(within(banner).getByRole('button', { name: 'Try another time' }));

    expect(
      screen.queryByRole('region', { name: 'Suggested work sessions' }),
    ).not.toBeInTheDocument();
    expect(screen.queryAllByRole('article')).toHaveLength(0);
    expect(screen.getByText('November 16-22, 2026')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Generate study plan' })).toBeInTheDocument();
  });

  it('generate-plan-ui-1 replaces the previous suggestions when generating again', async () => {
    const user = userEvent.setup();
    render(<CalendarDashboard />);

    await submitAssignment(user);
    await screen.findByRole('region', { name: 'Suggested work sessions' });

    fetchMock.mockResolvedValue(scheduleResponse([placedSession(21, [9, 0], [10, 0])]));
    await submitAssignment(user, { title: 'Lab report', date: '2026-11-22', minutes: '60' });

    expect(
      await screen.findByRole('article', {
        name: 'Suggested session for Lab report: Saturday 11/21: 9:00 AM - 10:00 AM',
      }),
    ).toBeInTheDocument();
    expect(getBannerItems()).toEqual([
      'Lab report: Saturday 11/21: 9:00 AM - 10:00 AM',
    ]);
    expect(screen.getAllByRole('article')).toHaveLength(1);
  });
});
