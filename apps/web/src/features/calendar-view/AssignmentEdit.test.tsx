import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import CalendarDashboard from './components/CalendarDashboard';
import type { NewAssignment, UpcomingAssignment } from './types';
import { formatDueDate } from './week';

// Wednesday, November 18, 2026 at noon, local time.
const NOW = new Date(2026, 10, 18, 12, 0);

const ESTIMATE_ERROR = 'Estimated time must be a positive whole number of minutes.';

const ESSAY: UpcomingAssignment = {
  id: '1',
  title: 'Essay draft',
  deadline: new Date(2026, 10, 20, 23, 59).toISOString(),
  estimatedMinutes: 120,
};

const LAB_REPORT: UpcomingAssignment = {
  id: '2',
  title: 'Lab report',
  deadline: new Date(2026, 10, 25, 17, 30).toISOString(),
  estimatedMinutes: 90,
  completedMinutes: 30,
};

const OVERDUE_QUIZ: UpcomingAssignment = {
  id: '3',
  title: 'Quiz corrections',
  deadline: new Date(2026, 10, 17, 9, 0).toISOString(),
  estimatedMinutes: 30,
};

type UpdateHandler = (
  id: UpcomingAssignment['id'],
  assignment: NewAssignment,
) => Promise<void> | void;

function renderDashboard(
  onUpdateAssignment: UpdateHandler = vi.fn(),
  assignments: UpcomingAssignment[] = [ESSAY, LAB_REPORT],
) {
  render(
    <CalendarDashboard
      initialAssignments={assignments}
      onUpdateAssignment={onUpdateAssignment}
    />,
  );
}

async function openEditDialog(user: UserEvent, title: string) {
  await user.click(screen.getByRole('button', { name: `Edit ${title}` }));

  const dialog = screen.getByRole('dialog', { name: 'Edit assignment' });

  return {
    dialog,
    name: within(dialog).getByLabelText('Assignment name'),
    dueTime: within(dialog).getByLabelText('Due time'),
    dueDate: within(dialog).getByLabelText('Due date'),
    estimate: within(dialog).getByLabelText('Estimated time to complete (minutes)'),
    cancel: within(dialog).getByRole('button', { name: 'Cancel' }),
    save: within(dialog).getByRole('button', { name: 'Save changes' }),
  };
}

async function replaceText(user: UserEvent, input: HTMLElement, value: string) {
  await user.clear(input);
  await user.type(input, value);
}

// Changes every field of the Lab report and clicks Save changes.
async function editLabReport(user: UserEvent) {
  const form = await openEditDialog(user, 'Lab report');

  await replaceText(user, form.name, '  Lab report final  ');
  await replaceText(user, form.dueDate, '2026-11-19');
  await replaceText(user, form.dueTime, '08:15');
  await replaceText(user, form.estimate, '45');
  await user.click(form.save);
}

function getTaskItems() {
  return within(screen.getByRole('list', { name: 'Upcoming Tasks' })).getAllByRole('listitem');
}

describe('assignment-edit-ui-1: edit an assignment from Upcoming Tasks', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(NOW);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('assignment-edit-ui-1 shows an Edit button for each upcoming task', () => {
    renderDashboard();

    const [essayItem, labItem] = getTaskItems();

    expect(within(essayItem).getByRole('button', { name: 'Edit Essay draft' })).toHaveTextContent(
      'Edit',
    );
    expect(within(labItem).getByRole('button', { name: 'Edit Lab report' })).toHaveTextContent(
      'Edit',
    );
  });

  it('assignment-edit-ui-1 Edit opens a dialog filled in from that assignment', async () => {
    const user = userEvent.setup();
    renderDashboard();

    const form = await openEditDialog(user, 'Lab report');

    expect(form.name).toHaveValue('Lab report');
    expect(form.dueDate).toHaveValue('2026-11-25');
    expect(form.dueTime).toHaveValue('17:30');
    expect(form.estimate).toHaveValue(90);
    expect(form.cancel).toBeEnabled();
    expect(form.save).toBeEnabled();
    expect(
      within(form.dialog).queryByRole('button', { name: 'Generate work sessions' }),
    ).not.toBeInTheDocument();
  });

  it('assignment-edit-ui-1 saving valid changes calls onUpdateAssignment once and closes the dialog', async () => {
    const user = userEvent.setup();
    const onUpdateAssignment = vi.fn();
    renderDashboard(onUpdateAssignment);

    await editLabReport(user);

    expect(onUpdateAssignment).toHaveBeenCalledExactlyOnceWith(LAB_REPORT.id, {
      title: 'Lab report final',
      deadline: new Date(2026, 10, 19, 8, 15).toISOString(),
      estimatedMinutes: 45,
    });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('assignment-edit-ui-1 shows the saved changes and re-sorts the list by due date', async () => {
    const user = userEvent.setup();
    renderDashboard();

    await editLabReport(user);

    const [firstItem, secondItem] = getTaskItems();

    // The new deadline (Nov 19) is now earlier than the essay's (Nov 20).
    expect(firstItem).toHaveTextContent('Lab report final');
    expect(firstItem).toHaveTextContent(
      `Due ${formatDueDate(new Date(2026, 10, 19, 8, 15).toISOString())}`,
    );
    // 30 completed minutes are kept; the estimate is now 45 minutes.
    expect(firstItem).toHaveTextContent('Study time: 0.5 of 0.8 hours');
    expect(secondItem).toHaveTextContent('Essay draft');
  });

  it('assignment-edit-ui-1 rejects a blank name without calling onUpdateAssignment', async () => {
    const user = userEvent.setup();
    const onUpdateAssignment = vi.fn();
    renderDashboard(onUpdateAssignment);

    const form = await openEditDialog(user, 'Essay draft');
    await replaceText(user, form.name, '   ');
    await user.click(form.save);

    expect(within(form.dialog).getByRole('alert')).toHaveTextContent(
      'Assignment name is required.',
    );
    expect(onUpdateAssignment).not.toHaveBeenCalled();
  });

  it('assignment-edit-ui-1 rejects a past due date without calling onUpdateAssignment', async () => {
    const user = userEvent.setup();
    const onUpdateAssignment = vi.fn();
    renderDashboard(onUpdateAssignment);

    const form = await openEditDialog(user, 'Essay draft');
    await replaceText(user, form.dueDate, '2026-11-17');
    await user.click(form.save);

    expect(within(form.dialog).getByRole('alert')).toHaveTextContent(
      'Due date must be in the future.',
    );
    expect(onUpdateAssignment).not.toHaveBeenCalled();
  });

  it('assignment-edit-ui-1 rejects saving an overdue assignment without changing its deadline', async () => {
    const user = userEvent.setup();
    const onUpdateAssignment = vi.fn();
    renderDashboard(onUpdateAssignment, [OVERDUE_QUIZ]);

    const form = await openEditDialog(user, 'Quiz corrections');
    await replaceText(user, form.name, 'Quiz corrections v2');
    await user.click(form.save);

    expect(within(form.dialog).getByRole('alert')).toHaveTextContent(
      'Due date must be in the future.',
    );
    expect(onUpdateAssignment).not.toHaveBeenCalled();
  });

  it('assignment-edit-ui-1 rejects an estimated time of zero without calling onUpdateAssignment', async () => {
    const user = userEvent.setup();
    const onUpdateAssignment = vi.fn();
    renderDashboard(onUpdateAssignment);

    const form = await openEditDialog(user, 'Essay draft');
    fireEvent.change(form.estimate, { target: { value: '0' } });
    await user.click(form.save);

    expect(within(form.dialog).getByRole('alert')).toHaveTextContent(ESTIMATE_ERROR);
    expect(onUpdateAssignment).not.toHaveBeenCalled();
  });

  it('assignment-edit-ui-1 Cancel closes without saving and reopening shows the saved values', async () => {
    const user = userEvent.setup();
    const onUpdateAssignment = vi.fn();
    renderDashboard(onUpdateAssignment);

    let form = await openEditDialog(user, 'Essay draft');
    await replaceText(user, form.name, 'Changed name');
    await replaceText(user, form.estimate, '15');
    await user.click(form.cancel);

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(onUpdateAssignment).not.toHaveBeenCalled();
    expect(getTaskItems()[0]).toHaveTextContent('Essay draft');
    expect(getTaskItems()[0]).toHaveTextContent('Study time: 0 of 2 hours');

    form = await openEditDialog(user, 'Essay draft');

    expect(form.name).toHaveValue('Essay draft');
    expect(form.dueDate).toHaveValue('2026-11-20');
    expect(form.dueTime).toHaveValue('23:59');
    expect(form.estimate).toHaveValue(120);
  });

  it('assignment-edit-ui-1 Escape closes without saving', async () => {
    const user = userEvent.setup();
    const onUpdateAssignment = vi.fn();
    renderDashboard(onUpdateAssignment);

    const form = await openEditDialog(user, 'Essay draft');
    await replaceText(user, form.name, 'Changed name');
    await user.keyboard('{Escape}');

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(onUpdateAssignment).not.toHaveBeenCalled();
    expect(getTaskItems()[0]).toHaveTextContent('Essay draft');
  });

  it('assignment-edit-ui-1 disables Save changes while the save is in progress', async () => {
    const user = userEvent.setup();
    let finishSave = () => {};
    const onUpdateAssignment = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          finishSave = resolve;
        }),
    );
    renderDashboard(onUpdateAssignment);

    const form = await openEditDialog(user, 'Essay draft');
    await user.click(form.save);

    expect(form.save).toBeDisabled();

    // A second click while saving does nothing.
    await user.click(form.save);
    expect(onUpdateAssignment).toHaveBeenCalledTimes(1);

    await act(async () => finishSave());

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('assignment-edit-ui-1 shows an error and keeps the old values when the save fails', async () => {
    const user = userEvent.setup();
    const onUpdateAssignment = vi.fn().mockRejectedValue(new Error('network error'));
    renderDashboard(onUpdateAssignment);

    const form = await openEditDialog(user, 'Essay draft');
    await replaceText(user, form.name, 'Essay final');
    await user.click(form.save);

    expect(await within(form.dialog).findByRole('alert')).toHaveTextContent(
      "Couldn't save changes. Please try again.",
    );
    expect(screen.getByRole('dialog', { name: 'Edit assignment' })).toBeInTheDocument();
    expect(form.save).toBeEnabled();
    expect(getTaskItems()[0]).toHaveTextContent('Essay draft');
    expect(screen.queryByText('Essay final')).not.toBeInTheDocument();
  });
});
