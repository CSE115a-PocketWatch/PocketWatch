'use client';

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import AssignmentForm, { AssignmentFormError } from './AssignmentForm';
import DeleteAssignmentDialog from './DeleteAssignmentDialog';
import SuggestedSessionsBanner from './SuggestedSessionsBanner';
import UpcomingTasks from './UpcomingTasks';
import WeekGrid from './WeekGrid';
import {
  generateSessions,
  UnauthorizedError,
  type GeneratedPlan,
} from '../schedule-api';
import type { BusyTime, NewAssignment, SuggestedSession, UpcomingAssignment } from '../types';
import { formatWeekRange, getWeekStart } from '../week';

const NO_FREE_TIME_ERROR =
  "No study sessions fit before this due date. Adjust Preferences or Google Calendar availability, then try again.";
const GENERATE_ERROR = "Couldn't generate work sessions. Please try again.";
const SIGN_IN_ERROR = 'Sign in with Google to generate work sessions.';
const BUSY_SIGN_IN_ERROR = 'Sign in with Google to see your calendar.';
const BUSY_LOAD_ERROR = "Couldn't load your Google Calendar.";
const DAYS_IN_WEEK = 7;

type DashboardView = 'assignments' | 'calendar';

interface CalendarDashboardProps {
  today?: Date;
  view?: DashboardView;
  initialAssignments?: UpcomingAssignment[];
  onCreateAssignment?: (
    assignment: NewAssignment,
  ) => Promise<UpcomingAssignment | void> | UpcomingAssignment | void;
  onUpdateAssignment?: (
    id: UpcomingAssignment['id'],
    assignment: NewAssignment,
  ) => Promise<void> | void;
  onDeleteAssignment?: (id: UpcomingAssignment['id']) => Promise<void> | void;
  onGeneratePlan?: (assignments: UpcomingAssignment[]) => Promise<GeneratedPlan>;
  onUnauthorized?: () => void;
  // Loads Google Calendar busy times for the displayed week. Without it, none are shown.
  loadBusyTimes?: (from: Date, to: Date) => Promise<BusyTime[]>;
}

const subscribeToNothing = () => () => {};
const getStartOfToday = () => new Date().setHours(0, 0, 0, 0);
const getServerStartOfToday = () => null;

export default function CalendarDashboard({
  today,
  view = 'calendar',
  initialAssignments = [],
  onCreateAssignment,
  onUpdateAssignment,
  onDeleteAssignment,
  onGeneratePlan,
  onUnauthorized,
  loadBusyTimes,
}: CalendarDashboardProps) {
  const browserToday = useSyncExternalStore(
    subscribeToNothing,
    getStartOfToday,
    getServerStartOfToday,
  );

  const [assignments, setAssignments] = useState<UpcomingAssignment[]>(initialAssignments);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [assignmentToEdit, setAssignmentToEdit] = useState<UpcomingAssignment | null>(null);
  const [assignmentToDelete, setAssignmentToDelete] = useState<UpcomingAssignment | null>(null);
  const [suggestedSessions, setSuggestedSessions] = useState<SuggestedSession[]>([]);
  const [unplaced, setUnplaced] = useState<GeneratedPlan['unplaced']>([]);
  const [scheduleMessage, setScheduleMessage] = useState('');
  const [isGeneratingPlan, setIsGeneratingPlan] = useState(false);
  const [busyTimes, setBusyTimes] = useState<BusyTime[]>([]);
  const [busyTimesError, setBusyTimesError] = useState('');
  const [weekOffset, setWeekOffset] = useState(0);
  const nextLocalId = useRef(1);

  const currentDate = today ?? (browserToday === null ? null : new Date(browserToday));
  const displayedDate = currentDate ? new Date(currentDate.getTime()) : null;
  if (displayedDate) {
    displayedDate.setDate(displayedDate.getDate() + weekOffset * 7);
  }
  const weekStart = displayedDate ? getWeekStart(displayedDate) : null;
  const weekStartTime = weekStart ? weekStart.getTime() : null;

  useEffect(() => {
    if (view !== 'calendar' || !loadBusyTimes || weekStartTime === null) {
      return;
    }

    let isCurrent = true;
    const from = new Date(weekStartTime);
    const to = new Date(from);
    to.setDate(from.getDate() + DAYS_IN_WEEK);

    setBusyTimesError('');
    loadBusyTimes(from, to)
      .then((loaded) => {
        if (isCurrent) {
          setBusyTimes(loaded);
        }
      })
      .catch((error: unknown) => {
        if (isCurrent) {
          setBusyTimesError(
            error instanceof UnauthorizedError ? BUSY_SIGN_IN_ERROR : BUSY_LOAD_ERROR,
          );
        }
      });

    return () => {
      isCurrent = false;
    };
  }, [view, loadBusyTimes, weekStartTime]);

  async function handleCreateAssignment(assignment: NewAssignment): Promise<void> {
    const saved = await onCreateAssignment?.(assignment);
    let newAssignment: UpcomingAssignment;
    if (saved && typeof saved === 'object') {
      newAssignment = saved;
    } else {
      newAssignment = { ...assignment, id: 'local-' + String(nextLocalId.current++) };
    }

    setAssignments((current) => [...current, newAssignment]);
    setIsFormOpen(false);
  }

  async function handleGenerateSessions(assignment: NewAssignment) {
    setScheduleMessage('');
    setSuggestedSessions([]);
    setUnplaced([]);

    let plan: GeneratedPlan;
    try {
      plan = await generateSessions(assignment);
    } catch (error) {
      if (error instanceof UnauthorizedError) {
        onUnauthorized?.();
        throw new AssignmentFormError(SIGN_IN_ERROR);
      }
      throw new AssignmentFormError(GENERATE_ERROR);
    }

    if (plan.sessions.length === 0) {
      throw new AssignmentFormError(NO_FREE_TIME_ERROR);
    }

    await handleCreateAssignment(assignment);
    setUnplaced(plan.unplaced);
    setSuggestedSessions(
      [...plan.sessions].sort((a, b) => Date.parse(a.start) - Date.parse(b.start)),
    );
  }

  async function handleGeneratePlan() {
    if (!onGeneratePlan || assignments.length === 0) {
      return;
    }

    setIsGeneratingPlan(true);
    setScheduleMessage('');
    setSuggestedSessions([]);
    setUnplaced([]);

    try {
      const plan = await onGeneratePlan(assignments);
      setSuggestedSessions(plan.sessions);
      setUnplaced(plan.unplaced);
      if (plan.sessions.length === 0) {
        setScheduleMessage('No study sessions fit before the saved assignment deadlines.');
      }
    } catch (error) {
      if (error instanceof UnauthorizedError) {
        onUnauthorized?.();
        setScheduleMessage('Please sign in again to generate a plan.');
      } else {
        setScheduleMessage(
          "Couldn't generate the study plan. Check your calendar connection and try again.",
        );
      }
    } finally {
      setIsGeneratingPlan(false);
    }
  }

  async function handleUpdateAssignment(id: UpcomingAssignment['id'], changes: NewAssignment) {
    await onUpdateAssignment?.(id, changes);
    setAssignments((current) =>
      current.map((assignment) =>
        assignment.id === id ? { ...assignment, ...changes } : assignment,
      ),
    );
    setAssignmentToEdit(null);
  }

  async function handleConfirmDelete(id: UpcomingAssignment['id']) {
    await onDeleteAssignment?.(id);
    setAssignments((current) => current.filter((assignment) => assignment.id !== id));
    setAssignmentToDelete(null);
  }

  function dismissPlan() {
    setSuggestedSessions([]);
    setUnplaced([]);
    setScheduleMessage('');
  }

  return (
    <div className={'dashboard dashboard--' + view}>
      <header className="dashboard-header">
        <h1 className="dashboard-greeting">
          {view === 'assignments' ? 'Assignments' : 'Study calendar'}
        </h1>

        {suggestedSessions.length > 0 && view !== 'assignments' ? (
          <SuggestedSessionsBanner
            sessions={suggestedSessions}
            unplaced={unplaced}
            onDismiss={dismissPlan}
          />
        ) : view !== 'assignments' ? (
          <p className="dashboard-week-range">
            {displayedDate ? formatWeekRange(displayedDate) : ''}
          </p>
        ) : null}

        <div className="dashboard-header-actions">
          {scheduleMessage && (
            <p role="status" className="dashboard-schedule-message">
              {scheduleMessage}
            </p>
          )}
          {view === 'calendar' && (
            <button
              type="button"
              className="dashboard-generate-plan"
              onClick={handleGeneratePlan}
              disabled={isGeneratingPlan || assignments.length === 0}
            >
              {isGeneratingPlan ? 'Generating…' : 'Generate study plan'}
            </button>
          )}
          {view !== 'assignments' && (
            <div className="dashboard-week-controls" aria-label="Calendar week navigation">
              <button
                type="button"
                aria-label="Previous week"
                onClick={() => setWeekOffset((offset) => offset - 1)}
              >
                ‹
              </button>
              <button type="button" onClick={() => setWeekOffset(0)}>
                Today
              </button>
              <button
                type="button"
                aria-label="Next week"
                onClick={() => setWeekOffset((offset) => offset + 1)}
              >
                ›
              </button>
            </div>
          )}
        </div>
      </header>

      <UpcomingTasks
        assignments={assignments}
        onAddClick={() => setIsFormOpen(true)}
        onEditClick={setAssignmentToEdit}
        onDeleteClick={setAssignmentToDelete}
      />

      <main className="dashboard-calendar">
        {busyTimesError && (
          <p className="dashboard-calendar-note" role="status">
            {busyTimesError}
          </p>
        )}

        <WeekGrid weekStart={weekStart} sessions={suggestedSessions} busyTimes={busyTimes} />
      </main>

      {isFormOpen && (
        <div className="assignment-dialog-backdrop">
          <div
            className="assignment-dialog"
            role="dialog"
            aria-modal="true"
            aria-label="Add assignment"
            onKeyDown={(event) => {
              if (event.key === 'Escape') {
                setIsFormOpen(false);
              }
            }}
          >
            <AssignmentForm
              onSubmit={
                view === 'assignments' ? handleCreateAssignment : handleGenerateSessions
              }
              onCancel={() => setIsFormOpen(false)}
              submitLabel={view === 'assignments' ? 'Save assignment' : 'Generate work sessions'}
            />
          </div>
        </div>
      )}

      {assignmentToEdit && (
        <div className="assignment-dialog-backdrop">
          <div
            className="assignment-dialog"
            role="dialog"
            aria-modal="true"
            aria-label="Edit assignment"
            onKeyDown={(event) => {
              if (event.key === 'Escape') {
                setAssignmentToEdit(null);
              }
            }}
          >
            <AssignmentForm
              initialValues={assignmentToEdit}
              submitLabel="Save changes"
              onSubmit={(changes) => handleUpdateAssignment(assignmentToEdit.id, changes)}
              onCancel={() => setAssignmentToEdit(null)}
            />
          </div>
        </div>
      )}

      {assignmentToDelete && (
        <DeleteAssignmentDialog
          assignment={assignmentToDelete}
          onConfirm={handleConfirmDelete}
          onCancel={() => setAssignmentToDelete(null)}
        />
      )}
    </div>
  );
}
'use client';

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import AssignmentForm, { AssignmentFormError } from './AssignmentForm';
import DeleteAssignmentDialog from './DeleteAssignmentDialog';
import SuggestedSessionsBanner from './SuggestedSessionsBanner';
import UpcomingTasks from './UpcomingTasks';
import WeekGrid from './WeekGrid';
import { generateSessions, UnauthorizedError, type SessionTimes } from '../schedule-api';
import type { BusyTime, NewAssignment, SuggestedSession, UpcomingAssignment } from '../types';
import { addWeeks, formatWeekRange, getWeekStart } from '../week';

const NO_FREE_TIME_ERROR =
  "Can't generate work sessions: there isn't enough free time before the due date.";
const SIGN_IN_ERROR = 'Sign in with Google to generate work sessions.';
const GENERATE_ERROR = "Couldn't generate work sessions. Please try again.";
const BUSY_SIGN_IN_ERROR = 'Sign in with Google to see your calendar.';
const BUSY_LOAD_ERROR = "Couldn't load your Google Calendar.";

const DAYS_IN_WEEK = 7;

interface CalendarDashboardProps {
  userName?: string;
  today?: Date;
  initialAssignments?: UpcomingAssignment[];
  // Can return the saved assignment (with its id from the database).
  onCreateAssignment?: (
    assignment: NewAssignment,
  ) => Promise<UpcomingAssignment | void> | UpcomingAssignment | void;
  onUpdateAssignment?: (
    id: UpcomingAssignment['id'],
    assignment: NewAssignment,
  ) => Promise<void> | void;
  onDeleteAssignment?: (id: UpcomingAssignment['id']) => Promise<void> | void;
  // Loads Google Calendar busy times for the displayed week. Without it, none are shown.
  loadBusyTimes?: (from: Date, to: Date) => Promise<BusyTime[]>;
}

// The page is prerendered at build time, so the current date is read only in
// the browser. Otherwise the week label would show the week of the build.
const subscribeToNothing = () => () => {};
const getStartOfToday = () => new Date().setHours(0, 0, 0, 0);
const getServerStartOfToday = () => null;

export default function CalendarDashboard({
  userName = 'User',
  today,
  initialAssignments = [],
  onCreateAssignment,
  onUpdateAssignment,
  onDeleteAssignment,
  loadBusyTimes,
}: CalendarDashboardProps) {
  const browserToday = useSyncExternalStore(
    subscribeToNothing,
    getStartOfToday,
    getServerStartOfToday,
  );

  const [assignments, setAssignments] = useState<UpcomingAssignment[]>(initialAssignments);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [assignmentToEdit, setAssignmentToEdit] = useState<UpcomingAssignment | null>(null);
  const [assignmentToDelete, setAssignmentToDelete] = useState<UpcomingAssignment | null>(null);
  const [suggestedSessions, setSuggestedSessions] = useState<SuggestedSession[]>([]);
  const [busyTimes, setBusyTimes] = useState<BusyTime[]>([]);
  const [busyTimesError, setBusyTimesError] = useState('');
  // How many weeks away from this week the calendar is showing.
  const [weekOffset, setWeekOffset] = useState(0);
  // Gives an id to assignments that weren't saved to the database.
  const nextLocalId = useRef(1);

  const currentDate = today ?? (browserToday === null ? null : new Date(browserToday));
  const thisWeekStart = currentDate ? getWeekStart(currentDate) : null;
  // The week on screen: this week moved forward or back by weekOffset weeks.
  const weekStart = thisWeekStart ? addWeeks(thisWeekStart, weekOffset) : null;
  // A number, so the effect below only reruns when the week actually changes.
  const weekStartTime = weekStart ? weekStart.getTime() : null;

  // Loads busy times from Monday 12:00 AM to the next Monday 12:00 AM.
  useEffect(() => {
    if (!loadBusyTimes || weekStartTime === null) {
      return;
    }

    let isCurrent = true;
    const from = new Date(weekStartTime);
    const to = new Date(from);
    to.setDate(from.getDate() + DAYS_IN_WEEK);

    loadBusyTimes(from, to)
      .then((loaded) => {
        if (isCurrent) {
          setBusyTimes(loaded);
        }
      })
      .catch((error: unknown) => {
        if (isCurrent) {
          setBusyTimesError(
            error instanceof UnauthorizedError ? BUSY_SIGN_IN_ERROR : BUSY_LOAD_ERROR,
          );
        }
      });

    // Ignore a response that arrives after the week changed or the page closed.
    return () => {
      isCurrent = false;
    };
  }, [loadBusyTimes, weekStartTime]);

  // Adds a new assignment to the list. If saving fails, the form shows an error.
  async function handleCreateAssignment(assignment: NewAssignment) {
    const result = onCreateAssignment?.(assignment);
    // Waits only if the save is async (like the API call).
    const saved = result instanceof Promise ? await result : result;

    let newAssignment: UpcomingAssignment;
    if (saved) {
      newAssignment = saved;
    } else {
      newAssignment = { ...assignment, id: `local-${nextLocalId.current}` };
      nextLocalId.current += 1;
    }

    setAssignments((current) => [...current, newAssignment]);
    setIsFormOpen(false);
  }

  // Generates sessions before adding the assignment. If none can be generated,
  // the form shows why and stays open, and nothing is added.
  async function handleGenerateSessions(assignment: NewAssignment) {
    let sessionTimes: SessionTimes[];

    try {
      sessionTimes = await generateSessions(assignment);
    } catch (error) {
      throw new AssignmentFormError(
        error instanceof UnauthorizedError ? SIGN_IN_ERROR : GENERATE_ERROR,
      );
    }

    if (sessionTimes.length === 0) {
      throw new AssignmentFormError(NO_FREE_TIME_ERROR);
    }

    await handleCreateAssignment(assignment);
    setSuggestedSessions(
      sessionTimes
        .map((times) => ({ ...times, title: assignment.title }))
        .sort((a, b) => Date.parse(a.start) - Date.parse(b.start)),
    );
  }

  // If onUpdateAssignment throws, the form shows an error and the
  // assignment keeps its old values.
  async function handleUpdateAssignment(id: UpcomingAssignment['id'], changes: NewAssignment) {
    await onUpdateAssignment?.(id, changes);
    setAssignments((current) =>
      current.map((assignment) =>
        assignment.id === id ? { ...assignment, ...changes } : assignment,
      ),
    );
    setAssignmentToEdit(null);
  }

  // If onDeleteAssignment throws, the dialog shows an error and the
  // assignment stays in the list.
  async function handleConfirmDelete(id: UpcomingAssignment['id']) {
    await onDeleteAssignment?.(id);
    setAssignments((current) => current.filter((assignment) => assignment.id !== id));
    setAssignmentToDelete(null);
  }

  return (
    <div className="dashboard">
      <header className="dashboard-header">
        <h1 className="dashboard-greeting">Hello, {userName}!</h1>

        {suggestedSessions.length > 0 ? (
          <SuggestedSessionsBanner
            sessions={suggestedSessions}
            onDismiss={() => setSuggestedSessions([])}
          />
        ) : (
          <>
            <div className="dashboard-week-nav">
              <button
                type="button"
                aria-label="Previous week"
                onClick={() => setWeekOffset(weekOffset - 1)}
              >
                ‹
              </button>

              <p className="dashboard-week-range">
                {weekStart ? formatWeekRange(weekStart) : ''}
              </p>

              <button
                type="button"
                aria-label="Next week"
                onClick={() => setWeekOffset(weekOffset + 1)}
              >
                ›
              </button>

              {/* Only show Today when looking at a different week. */}
              {weekOffset !== 0 && (
                <button type="button" onClick={() => setWeekOffset(0)}>
                  Today
                </button>
              )}
            </div>

            <button type="button" className="dashboard-edit-view">
              Edit View
            </button>
          </>
        )}
      </header>

      <UpcomingTasks
        assignments={assignments}
        onAddClick={() => setIsFormOpen(true)}
        onEditClick={setAssignmentToEdit}
        onDeleteClick={setAssignmentToDelete}
      />

      <main className="dashboard-calendar">
        {busyTimesError && (
          <p className="dashboard-calendar-note" role="status">
            {busyTimesError}
          </p>
        )}

        <WeekGrid
          weekStart={weekStart}
          sessions={suggestedSessions}
          busyTimes={busyTimes}
          today={currentDate}
        />
      </main>

      {isFormOpen && (
        <div className="assignment-dialog-backdrop">
          <div
            className="assignment-dialog"
            role="dialog"
            aria-modal="true"
            aria-label="Add assignment"
            onKeyDown={(event) => {
              if (event.key === 'Escape') {
                setIsFormOpen(false);
              }
            }}
          >
            <AssignmentForm
              onSubmit={handleGenerateSessions}
              onCancel={() => setIsFormOpen(false)}
            />
          </div>
        </div>
      )}

      {assignmentToEdit && (
        <div className="assignment-dialog-backdrop">
          <div
            className="assignment-dialog"
            role="dialog"
            aria-modal="true"
            aria-label="Edit assignment"
            onKeyDown={(event) => {
              if (event.key === 'Escape') {
                setAssignmentToEdit(null);
              }
            }}
          >
            <AssignmentForm
              initialValues={assignmentToEdit}
              submitLabel="Save changes"
              onSubmit={(changes) => handleUpdateAssignment(assignmentToEdit.id, changes)}
              onCancel={() => setAssignmentToEdit(null)}
            />
          </div>
        </div>
      )}

      {assignmentToDelete && (
        <DeleteAssignmentDialog
          assignment={assignmentToDelete}
          onConfirm={handleConfirmDelete}
          onCancel={() => setAssignmentToDelete(null)}
        />
      )}
    </div>
  );
}
