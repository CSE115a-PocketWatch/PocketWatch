import { useId } from 'react';
import type { UpcomingAssignment } from '../types';
import { formatDueDate, getWeekStart } from '../week';
import { formatStudyTime, isOverdue, toHours } from '../study-time';

interface AssignmentsListProps {
  assignments: UpcomingAssignment[];
  onAddClick: () => void;
  onEditClick: (assignment: UpcomingAssignment) => void;
  onDeleteClick: (assignment: UpcomingAssignment) => void;
  // The current time. Tests pass a fixed date; the app uses the real time.
  now?: Date;
}

type GroupKey = 'overdue' | 'this-week' | 'later';

const GROUPS: { key: GroupKey; title: string }[] = [
  { key: 'overdue', title: 'Overdue' },
  { key: 'this-week', title: 'This week' },
  { key: 'later', title: 'Later' },
];

const DAYS_IN_WEEK = 7;

// Overdue: due before now. This week: due by Sunday 11:59 PM. Later: everything after.
// Nothing here is stored; it's worked out from the deadline each time the page draws.
function getGroupKey(deadline: string, now: Date, nextWeekStart: Date): GroupKey {
  if (isOverdue(deadline, now)) {
    return 'overdue';
  }

  return Date.parse(deadline) < nextWeekStart.getTime() ? 'this-week' : 'later';
}

// 90 -> "1.5 hours", 60 -> "1 hour".
function formatEstimate(minutes: number): string {
  const hours = toHours(minutes);
  return `${hours} ${hours === 1 ? 'hour' : 'hours'}`;
}

function AssignmentsGroup({
  title,
  groupKey,
  assignments,
  onEditClick,
  onDeleteClick,
}: {
  title: string;
  groupKey: GroupKey;
  assignments: UpcomingAssignment[];
  onEditClick: (assignment: UpcomingAssignment) => void;
  onDeleteClick: (assignment: UpcomingAssignment) => void;
}) {
  const headingId = useId();

  return (
    <section className={`assignments-group assignments-group--${groupKey}`}>
      <h2 id={headingId}>
        {title} ({assignments.length})
      </h2>

      <table className="assignments-table" aria-labelledby={headingId}>
        <thead>
          <tr>
            <th scope="col">Assignment</th>
            <th scope="col">Due</th>
            <th scope="col">Estimated time</th>
            <th scope="col">Study time</th>
            <th scope="col">
              <span className="visually-hidden">Actions</span>
            </th>
          </tr>
        </thead>

        <tbody>
          {assignments.map((assignment) => (
            <tr key={assignment.id}>
              <td className="assignments-table-title">{assignment.title}</td>
              <td className="assignments-table-due">{formatDueDate(assignment.deadline)}</td>
              <td>{formatEstimate(assignment.estimatedMinutes)}</td>
              <td>
                {formatStudyTime(assignment.completedMinutes ?? 0, assignment.estimatedMinutes)}
              </td>
              <td className="assignments-table-actions">
                <button
                  type="button"
                  className="upcoming-task-edit"
                  aria-label={`Edit ${assignment.title}`}
                  onClick={() => onEditClick(assignment)}
                >
                  Edit
                </button>
                <button
                  type="button"
                  className="upcoming-task-delete"
                  aria-label={`Delete ${assignment.title}`}
                  onClick={() => onDeleteClick(assignment)}
                >
                  Delete
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

export default function AssignmentsList({
  assignments,
  onAddClick,
  onEditClick,
  onDeleteClick,
  now = new Date(),
}: AssignmentsListProps) {
  const nextWeekStart = getWeekStart(now);
  nextWeekStart.setDate(nextWeekStart.getDate() + DAYS_IN_WEEK);

  const sortedAssignments = [...assignments].sort(
    (a, b) => Date.parse(a.deadline) - Date.parse(b.deadline),
  );
  const count = sortedAssignments.length;

  return (
    <div className="assignments-list">
      <div className="assignments-list-header">
        <p className="assignments-count">
          {count} {count === 1 ? 'assignment' : 'assignments'}
        </p>

        <button type="button" className="button-primary assignments-add" onClick={onAddClick}>
          + Add assignment
        </button>
      </div>

      {count === 0 ? (
        <p className="assignments-empty">No assignments yet. Add one to get started.</p>
      ) : (
        GROUPS.map(({ key, title }) => {
          const groupAssignments = sortedAssignments.filter(
            (assignment) => getGroupKey(assignment.deadline, now, nextWeekStart) === key,
          );

          return groupAssignments.length === 0 ? null : (
            <AssignmentsGroup
              key={key}
              title={title}
              groupKey={key}
              assignments={groupAssignments}
              onEditClick={onEditClick}
              onDeleteClick={onDeleteClick}
            />
          );
        })
      )}
    </div>
  );
}
