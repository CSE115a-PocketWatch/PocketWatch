'use client';

import Link from 'next/link';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import AssignmentForm, { AssignmentFormError } from './AssignmentForm';
import AssignmentsList from './AssignmentsList';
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

const MS_PER_MINUTE = 60_000;

// Each assignment's estimate minus the minutes already added to the calendar for it.
// Assignments with no time left are left out.
function getRemainingWork(
  assignments: UpcomingAssignment[],
  addedSessions: SuggestedSession[],
): UpcomingAssignment[] {
  const addedMinutes = new Map<UpcomingAssignment['id'], number>();

  for (const session of addedSessions) {
    if (session.assignmentId) {
      const minutes = (Date.parse(session.end) - Date.parse(session.start)) / MS_PER_MINUTE;
      addedMinutes.set(session.assignmentId, (addedMinutes.get(session.assignmentId) ?? 0) + minutes);
    }
  }

  return assignments
    .map((assignment) => ({
      ...assignment,
      estimatedMinutes: Math.round(
        assignment.estimatedMinutes - (addedMinutes.get(assignment.id) ?? 0),
      ),
    }))
    .filter((assignment) => assignment.estimatedMinutes > 0);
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
  // Sessions kept with "Add to calendar". Not saved anywhere yet, so a reload clears them.
  const [addedSessions, setAddedSessions] = useState<SuggestedSession[]>([]);
  const [showTryAnotherTimeNote, setShowTryAnotherTimeNote] = useState(false);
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

    loadBusyTimes(from, to)
      .then((loaded) => {
        if (isCurrent) {
          setBusyTimesError('');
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

  // Saves a new assignment, adds it to the list, and returns it with its id.
  async function saveNewAssignment(assignment: NewAssignment): Promise<UpcomingAssignment> {
    const saved = await onCreateAssignment?.(assignment);
    let newAssignment: UpcomingAssignment;
    if (saved && typeof saved === 'object') {
      newAssignment = saved;
    } else {
      newAssignment = { ...assignment, id: 'local-' + String(nextLocalId.current++) };
    }

    setAssignments((current) => [...current, newAssignment]);
    setIsFormOpen(false);
    return newAssignment;
  }

  async function handleCreateAssignment(assignment: NewAssignment): Promise<void> {
    await saveNewAssignment(assignment);
  }

  // Drops the suggested and added sessions of an assignment that was edited or deleted,
  // since they may no longer fit its deadline or estimate.
  function removeSessionsFor(id: UpcomingAssignment['id']) {
    setSuggestedSessions((current) => current.filter((session) => session.assignmentId !== id));
    setAddedSessions((current) => current.filter((session) => session.assignmentId !== id));
  }

  async function handleGenerateSessions(assignment: NewAssignment) {
    setScheduleMessage('');
    setSuggestedSessions([]);
    setUnplaced([]);
    setShowTryAnotherTimeNote(false);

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

    const saved = await saveNewAssignment(assignment);
    setUnplaced(plan.unplaced);
    setSuggestedSessions(
      plan.sessions
        .map((session) => ({ ...session, assignmentId: saved.id }))
        .sort((a, b) => Date.parse(a.start) - Date.parse(b.start)),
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
    setShowTryAnotherTimeNote(false);

    // Only ask for the time that isn't already on the calendar.
    const remainingWork = getRemainingWork(assignments, addedSessions);
    if (remainingWork.length === 0) {
      setScheduleMessage('All your assignments already have study sessions on the calendar.');
      setIsGeneratingPlan(false);
      return;
    }

    try {
      const plan = await onGeneratePlan(remainingWork);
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
    removeSessionsFor(id);
    setAssignmentToEdit(null);
  }

  async function handleConfirmDelete(id: UpcomingAssignment['id']) {
    await onDeleteAssignment?.(id);
    setAssignments((current) => current.filter((assignment) => assignment.id !== id));
    removeSessionsFor(id);
    setAssignmentToDelete(null);
  }

  function clearSuggestions() {
    setSuggestedSessions([]);
    setUnplaced([]);
    setScheduleMessage('');
  }

  // Keeps the suggestions on the calendar, skipping any that were already added.
  function handleAddToCalendar() {
    setAddedSessions((current) => [
      ...current,
      ...suggestedSessions.filter(
        (session) =>
          !current.some(
            (added) =>
              added.title === session.title &&
              added.start === session.start &&
              added.end === session.end,
          ),
      ),
    ]);
    clearSuggestions();
  }

  // The scheduler gives the same times for the same inputs, so point the student to
  // their preferences instead of generating again right away.
  function handleTryAnotherTime() {
    clearSuggestions();
    setShowTryAnotherTimeNote(true);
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
            onAddToCalendar={handleAddToCalendar}
            onTryAnotherTime={handleTryAnotherTime}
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
              {weekOffset !== 0 && (
                <button type="button" onClick={() => setWeekOffset(0)}>
                  Today
                </button>
              )}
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

      {view === 'assignments' ? (
        <AssignmentsList
          assignments={assignments}
          onAddClick={() => setIsFormOpen(true)}
          onEditClick={setAssignmentToEdit}
          onDeleteClick={setAssignmentToDelete}
        />
      ) : (
        <>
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

            {showTryAnotherTimeNote && (
              <p className="dashboard-calendar-note" role="status">
                Not these times? <Link href="/profile/preferences">Change your preferences</Link>,
                then generate again. Added sessions aren&apos;t saved yet, so leaving this page
                clears them.
              </p>
            )}

            <WeekGrid
              weekStart={weekStart}
              sessions={suggestedSessions}
              addedSessions={addedSessions}
              busyTimes={busyTimes}
              today={currentDate}
            />
          </main>
        </>
      )}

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
