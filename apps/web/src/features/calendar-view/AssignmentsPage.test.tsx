import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import CalendarDashboard from './components/CalendarDashboard';
import type { UpcomingAssignment } from './types';
import { formatDueDate } from './week';

// Wednesday, November 18, 2026 at noon, local time. "This week" ends Sunday, November 22.
const NOW = new Date(2026, 10, 18, 12, 0);

function assignment(
  id: string,
  title: string,
  deadline: Date,
  estimatedMinutes = 60,
): UpcomingAssignment {
  return { id, title, deadline: deadline.toISOString(), estimatedMinutes };
}

const ASSIGNMENTS = [
  assignment('a1', 'Final project', new Date(2026, 10, 30, 23, 59), 360),
  assignment('a2', 'Lab report', new Date(2026, 10, 17, 23, 59), 90),
  assignment('a3', 'Problem set', new Date(2026, 10, 22, 23, 59)),
  assignment('a4', 'Essay draft', new Date(2026, 10, 20, 17, 0), 120),
  // Just after Sunday ends, so it belongs to Later.
  assignment('a5', 'Reading notes', new Date(2026, 10, 23, 0, 30), 30),
];

function renderAssignmentsPage(assignments: UpcomingAssignment[] = ASSIGNMENTS) {
  render(<CalendarDashboard view="assignments" initialAssignments={assignments} />);
}

// The assignment titles in a group's table, top to bottom.
function getGroupTitles(groupName: string) {
  const table = screen.getByRole('table', { name: groupName });

  return within(table)
    .getAllByRole('row')
    .slice(1)
    .map((row) => within(row).getAllByRole('cell')[0].textContent);
}

describe('assignments-page-ui-1: all assignments grouped by due date', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(NOW);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('assignments-page-ui-1 groups assignments into Overdue, This week, and Later, each sorted by due date', () => {
    renderAssignmentsPage();

    expect(screen.getByText('5 assignments')).toBeInTheDocument();
    expect(getGroupTitles('Overdue (1)')).toEqual(['Lab report']);
    expect(getGroupTitles('This week (2)')).toEqual(['Essay draft', 'Problem set']);
    expect(getGroupTitles('Later (2)')).toEqual(['Reading notes', 'Final project']);
  });

  it('assignments-page-ui-1 shows the due date, estimated time, and study time for each assignment', () => {
    renderAssignmentsPage();

    const row = within(screen.getByRole('table', { name: 'Overdue (1)' })).getAllByRole('row')[1];
    const cells = within(row).getAllByRole('cell');

    expect(cells[0]).toHaveTextContent('Lab report');
    expect(cells[1]).toHaveTextContent(formatDueDate(new Date(2026, 10, 17, 23, 59).toISOString()));
    expect(cells[2]).toHaveTextContent('1.5 hours');
    expect(cells[3]).toHaveTextContent('0 of 1.5 hours');
  });

  it('assignments-page-ui-1 hides groups with no assignments and shows an empty message when there are none', () => {
    renderAssignmentsPage([assignment('a3', 'Problem set', new Date(2026, 10, 22, 23, 59))]);

    expect(screen.getByText('1 assignment')).toBeInTheDocument();
    expect(screen.queryByRole('table', { name: /Overdue/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('table', { name: /Later/ })).not.toBeInTheDocument();

    renderAssignmentsPage([]);

    expect(screen.getByText('No assignments yet. Add one to get started.')).toBeInTheDocument();
  });

  it('assignments-page-ui-1 does not show the Upcoming Tasks sidebar or the week calendar', () => {
    renderAssignmentsPage();

    expect(screen.queryByRole('heading', { name: 'Upcoming Tasks' })).not.toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Week calendar' })).not.toBeInTheDocument();
  });

  it('assignments-page-ui-1 Add assignment opens the add form with a Save assignment button', async () => {
    const user = userEvent.setup();
    renderAssignmentsPage();

    await user.click(screen.getByRole('button', { name: '+ Add assignment' }));

    const dialog = screen.getByRole('dialog', { name: 'Add assignment' });
    expect(within(dialog).getByRole('button', { name: 'Save assignment' })).toBeInTheDocument();
  });

  it('assignments-page-ui-1 Edit opens the edit form filled in, and Delete opens the delete confirmation', async () => {
    const user = userEvent.setup();
    renderAssignmentsPage();

    await user.click(screen.getByRole('button', { name: 'Edit Essay draft' }));
    const editDialog = screen.getByRole('dialog', { name: 'Edit assignment' });
    expect(within(editDialog).getByLabelText('Assignment name')).toHaveValue('Essay draft');
    await user.click(within(editDialog).getByRole('button', { name: 'Cancel' }));

    await user.click(screen.getByRole('button', { name: 'Delete Essay draft' }));
    expect(screen.getByRole('alertdialog', { name: 'Delete Essay draft?' })).toBeInTheDocument();
  });
});
