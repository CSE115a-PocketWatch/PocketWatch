import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import CalendarDashboard from './components/CalendarDashboard';
import type { GeneratedPlan } from './schedule-api';
import type { SuggestedSession, UpcomingAssignment } from './types';

// Wednesday, November 18, 2026 at noon, local time. The grid shows November 16-22.
const NOW = new Date(2026, 10, 18, 12, 0);

const ESSAY: UpcomingAssignment = {
  id: 'a1',
  title: 'Essay draft',
  deadline: new Date(2026, 10, 25, 23, 59).toISOString(),
  estimatedMinutes: 180,
};

function session(title: string, day: number, startHour: number, endHour: number, startMinute = 0) {
  return {
    title,
    start: new Date(2026, 10, day, startHour, startMinute).toISOString(),
    end: new Date(2026, 10, day, endHour, startMinute).toISOString(),
    assignmentId: ESSAY.id,
  } satisfies SuggestedSession;
}

const THURSDAY = session('Essay draft', 19, 13, 14, 30);
const FRIDAY = session('Essay draft', 20, 15, 17);
const SATURDAY = session('Essay draft', 21, 9, 10);

const THURSDAY_TIME = 'Thursday 11/19: 1:30 PM - 2:30 PM';
const FRIDAY_TIME = 'Friday 11/20: 3:00 PM - 5:00 PM';
const SATURDAY_TIME = 'Saturday 11/21: 9:00 AM - 10:00 AM';

function plan(sessions: SuggestedSession[]): GeneratedPlan {
  return { sessions, unplaced: [] };
}

function renderCalendar(
  onGeneratePlan = vi.fn(async () => plan([THURSDAY, FRIDAY])),
  assignments: UpcomingAssignment[] = [ESSAY],
) {
  render(<CalendarDashboard initialAssignments={assignments} onGeneratePlan={onGeneratePlan} />);
  return onGeneratePlan;
}

// Needs more time than Thursday and Friday together (180 minutes), so generating again
// still has work left to schedule.
const LONG_ESSAY: UpcomingAssignment = { ...ESSAY, estimatedMinutes: 600 };

async function generate(user: UserEvent) {
  await user.click(screen.getByRole('button', { name: 'Generate study plan' }));
  return screen.findByRole('region', { name: 'Suggested work sessions' });
}

function getSessionNames() {
  return screen.queryAllByRole('article').map((block) => block.getAttribute('aria-label'));
}

describe('calendar-confirm-ui-1: confirm suggested study sessions', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(NOW);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('calendar-confirm-ui-1 shows Add to calendar and Try another time, with the sessions as suggestions', async () => {
    const user = userEvent.setup();
    renderCalendar();

    const banner = await generate(user);

    expect(within(banner).getByRole('button', { name: 'Add to calendar' })).toBeInTheDocument();
    expect(within(banner).getByRole('button', { name: 'Try another time' })).toBeInTheDocument();
    expect(getSessionNames()).toEqual([
      `Suggested session for Essay draft: ${THURSDAY_TIME}`,
      `Suggested session for Essay draft: ${FRIDAY_TIME}`,
    ]);
  });

  it('calendar-confirm-ui-1 Add to calendar keeps each session in the same place and closes the banner', async () => {
    const user = userEvent.setup();
    renderCalendar();

    const banner = await generate(user);
    const suggested = screen.getByRole('article', {
      name: `Suggested session for Essay draft: ${THURSDAY_TIME}`,
    });
    const suggestedPlace = {
      day: suggested.closest('[data-day]')?.getAttribute('data-day'),
      top: suggested.style.top,
      height: suggested.style.height,
    };

    await user.click(within(banner).getByRole('button', { name: 'Add to calendar' }));

    const added = screen.getByRole('article', {
      name: `Study session for Essay draft: ${THURSDAY_TIME}`,
    });

    expect(added.closest('[data-day]')).toHaveAttribute('data-day', suggestedPlace.day);
    expect(added.style.top).toBe(suggestedPlace.top);
    expect(added.style.height).toBe(suggestedPlace.height);
    expect(getSessionNames()).toEqual([
      `Study session for Essay draft: ${THURSDAY_TIME}`,
      `Study session for Essay draft: ${FRIDAY_TIME}`,
    ]);
    expect(
      screen.queryByRole('region', { name: 'Suggested work sessions' }),
    ).not.toBeInTheDocument();
    expect(screen.getByText('November 16-22, 2026')).toBeInTheDocument();
  });

  it('calendar-confirm-ui-1 Try another time removes the suggestions and links to preferences', async () => {
    const user = userEvent.setup();
    renderCalendar();

    const banner = await generate(user);
    await user.click(within(banner).getByRole('button', { name: 'Try another time' }));

    expect(getSessionNames()).toEqual([]);
    expect(
      screen.queryByRole('region', { name: 'Suggested work sessions' }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent(
      'Not these times? Change your preferences, then generate again.',
    );
    expect(screen.getByRole('link', { name: 'Change your preferences' })).toHaveAttribute(
      'href',
      '/profile/preferences',
    );
  });

  it('calendar-confirm-ui-1 generating again keeps added sessions, and they stay after changing weeks', async () => {
    const user = userEvent.setup();
    const onGeneratePlan = vi
      .fn(async () => plan([SATURDAY]))
      .mockResolvedValueOnce(plan([THURSDAY, FRIDAY]));
    renderCalendar(onGeneratePlan, [LONG_ESSAY]);

    let banner = await generate(user);
    await user.click(within(banner).getByRole('button', { name: 'Add to calendar' }));

    banner = await generate(user);

    expect(getSessionNames()).toEqual([
      `Study session for Essay draft: ${THURSDAY_TIME}`,
      `Study session for Essay draft: ${FRIDAY_TIME}`,
      `Suggested session for Essay draft: ${SATURDAY_TIME}`,
    ]);

    await user.click(within(banner).getByRole('button', { name: 'Try another time' }));
    await user.click(screen.getByRole('button', { name: 'Next week' }));

    expect(getSessionNames()).toEqual([]);

    await user.click(screen.getByRole('button', { name: 'Previous week' }));

    expect(getSessionNames()).toEqual([
      `Study session for Essay draft: ${THURSDAY_TIME}`,
      `Study session for Essay draft: ${FRIDAY_TIME}`,
    ]);
  });

  it('calendar-confirm-ui-1 deleting an assignment removes its added sessions', async () => {
    const user = userEvent.setup();
    renderCalendar();

    const banner = await generate(user);
    await user.click(within(banner).getByRole('button', { name: 'Add to calendar' }));
    await user.click(screen.getByRole('button', { name: 'Delete Essay draft' }));
    await user.click(
      within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Delete' }),
    );

    expect(await screen.findByText('No upcoming tasks')).toBeInTheDocument();
    expect(getSessionNames()).toEqual([]);
  });

  it('calendar-confirm-ui-1 editing an assignment removes its added sessions', async () => {
    const user = userEvent.setup();
    renderCalendar();

    const banner = await generate(user);
    await user.click(within(banner).getByRole('button', { name: 'Add to calendar' }));
    await user.click(screen.getByRole('button', { name: 'Edit Essay draft' }));

    const dialog = screen.getByRole('dialog', { name: 'Edit assignment' });
    const estimate = within(dialog).getByLabelText('Estimated time to complete (minutes)');
    await user.clear(estimate);
    await user.type(estimate, '240');
    await user.click(within(dialog).getByRole('button', { name: 'Save changes' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(getSessionNames()).toEqual([]);
  });

  it('calendar-confirm-ui-1 generating again only asks for the time not already added', async () => {
    const user = userEvent.setup();
    const onGeneratePlan = vi.fn(async () => plan([THURSDAY]));
    render(
      <CalendarDashboard
        initialAssignments={[{ ...ESSAY, estimatedMinutes: 120 }]}
        onGeneratePlan={onGeneratePlan}
      />,
    );

    // The Thursday session is 60 of the 120 minutes.
    let banner = await generate(user);
    await user.click(within(banner).getByRole('button', { name: 'Add to calendar' }));
    banner = await generate(user);

    expect(onGeneratePlan).toHaveBeenLastCalledWith([
      expect.objectContaining({ id: ESSAY.id, estimatedMinutes: 60 }),
    ]);

    // Adding another 60 minutes covers the whole estimate, so nothing is left to schedule.
    onGeneratePlan.mockResolvedValueOnce(plan([SATURDAY]));
    await user.click(within(banner).getByRole('button', { name: 'Try another time' }));
    banner = await generate(user);
    await user.click(within(banner).getByRole('button', { name: 'Add to calendar' }));
    await user.click(screen.getByRole('button', { name: 'Generate study plan' }));

    expect(onGeneratePlan).toHaveBeenCalledTimes(3);
    expect(
      screen.getByText('All your assignments already have study sessions on the calendar.'),
    ).toBeInTheDocument();
  });

  it('calendar-confirm-ui-1 adding the same suggestions twice does not duplicate them', async () => {
    const user = userEvent.setup();
    renderCalendar(undefined, [LONG_ESSAY]);

    let banner = await generate(user);
    await user.click(within(banner).getByRole('button', { name: 'Add to calendar' }));
    banner = await generate(user);
    await user.click(within(banner).getByRole('button', { name: 'Add to calendar' }));

    expect(getSessionNames()).toEqual([
      `Study session for Essay draft: ${THURSDAY_TIME}`,
      `Study session for Essay draft: ${FRIDAY_TIME}`,
    ]);
  });
});
