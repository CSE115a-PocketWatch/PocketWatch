'use client';

import { useRef, useState, useSyncExternalStore } from 'react';
import AssignmentForm from './AssignmentForm';
import DeleteAssignmentDialog from './DeleteAssignmentDialog';
import SuggestedSessionsBanner from './SuggestedSessionsBanner';
import UpcomingTasks from './UpcomingTasks';
import WeekGrid from './WeekGrid';
import {
  generateSessions,
  UnauthorizedError,
  type GeneratedPlan,
  type SessionTimes,
} from '../schedule-api';
import type { NewAssignment, SuggestedSession, UpcomingAssignment } from '../types';
import { formatWeekRange, getWeekStart } from '../week';

const NO_FREE_TIME_ERROR =
  "Can't generate work sessions: there isn't enough free time before the due date.";
const GENERATE_ERROR = "Couldn't generate work sessions. The assignment was saved.";

type DashboardView = 'dashboard' | 'assignments' | 'calendar';

interface CalendarDashboardProps {
  userName?: string;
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
  onOpenCalendar?: () => void;
}

const subscribeToNothing = () => () => {};
const getStartOfToday = () => new Date().setHours(0, 0, 0, 0);
const getServerStartOfToday = () => null;

export default function CalendarDashboard({
  userName = 'User',
  today,
  view = 'dashboard',
  initialAssignments = [],
  onCreateAssignment,
  onUpdateAssignment,
  onDeleteAssignment,
  onGeneratePlan,
  onUnauthorized,
  onOpenCalendar,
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
  const [weekOffset, setWeekOffset] = useState(0);
  const nextLocalId = useRef(1);

  const currentDate = today ?? (browserToday === null ? null : new Date(browserToday));
  const displayedDate = currentDate ? new Date(currentDate.getTime()) : null;
  if (displayedDate) {
    displayedDate.setDate(displayedDate.getDate() + weekOffset * 7);
  }

  async function handleCreateAssignment(assignment: NewAssignment): Promise<void> {
    const saved = await onCreateAssignment?.(assignment);
    const newAssignment =
      saved ?? { ...assignment, id: 'local-' + String(nextLocalId.current++) };

    setAssignments((current) => [...current, newAssignment]);
    setIsFormOpen(false);
  }

  async function handleGenerateSessions(assignment: NewAssignment) {
    setScheduleMessage('');
    setSuggestedSessions([]);
    setUnplaced([]);

    await handleCreateAssignment(assignment);

    let sessionTimes: SessionTimes[];
    try {
      sessionTimes = await generateSessions(assignment);
    } catch (error) {
      if (error instanceof UnauthorizedError) {
        onUnauthorized?.();
        setScheduleMessage('Please sign in again to generate a plan.');
      } else {
        setScheduleMessage(GENERATE_ERROR);
      }
      return;
    }

    if (sessionTimes.length === 0) {
      setScheduleMessage(NO_FREE_TIME_ERROR);
      return;
    }

    setSuggestedSessions(
      sessionTimes
        .map((times) => ({ ...times, title: assignment.title }))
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
          {view === 'assignments'
            ? 'Assignments'
            : view === 'calendar'
              ? 'Study calendar'
              : 'Hello, ' + userName + '!'}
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
          {view === 'dashboard' && suggestedSessions.length === 0 && (
            <button type="button" className="dashboard-edit-view" onClick={onOpenCalendar}>
              Edit View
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
        <WeekGrid
          weekStart={displayedDate ? getWeekStart(displayedDate) : null}
          sessions={suggestedSessions}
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
