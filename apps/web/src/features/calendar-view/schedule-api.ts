import type { NewAssignment, SuggestedSession, UpcomingAssignment } from './types';

const NEW_ASSIGNMENT_ID = 'new-assignment';

export class UnauthorizedError extends Error {}

export interface GeneratedPlan {
  sessions: SuggestedSession[];
  unplaced: Array<{ title: string; remainingMinutes: number }>;
}

interface ApiPlan {
  sessions: Array<{ assignmentId: string; start: string; end: string }>;
  unplaced: Array<{ assignmentId: string; remainingMinutes: number }>;
}

function isApiPlan(value: unknown): value is ApiPlan {
  const plan = value as Partial<ApiPlan> | null;

  return (
    Array.isArray(plan?.sessions) &&
    plan.sessions.every(
      (session) =>
        typeof session.assignmentId === 'string' &&
        typeof session.start === 'string' &&
        typeof session.end === 'string' &&
        !Number.isNaN(Date.parse(session.start)) &&
        !Number.isNaN(Date.parse(session.end)),
    ) &&
    Array.isArray(plan.unplaced) &&
    plan.unplaced.every(
      (item) =>
        typeof item.assignmentId === 'string' &&
        typeof item.remainingMinutes === 'number',
    )
  );
}

async function requestPlan(
  assignments: Array<Pick<UpcomingAssignment, 'id' | 'deadline' | 'estimatedMinutes'>>,
): Promise<ApiPlan> {
  const response = await fetch('/api/schedule/generate', {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ assignments }),
  });

  if (response.status === 401) {
    throw new UnauthorizedError();
  }

  if (!response.ok) {
    throw new Error(`Generate request failed (${response.status})`);
  }

  const data: unknown = await response.json();
  if (!isApiPlan(data)) {
    throw new Error('Generate response is missing sessions or unplaced work');
  }

  return data;
}

export async function generateSessions(assignment: NewAssignment): Promise<GeneratedPlan> {
  const plan = await requestPlan([{ ...assignment, id: NEW_ASSIGNMENT_ID }]);

  return {
    sessions: plan.sessions.map(({ start, end }) => ({
      title: assignment.title,
      start,
      end,
    })),
    unplaced: plan.unplaced.map(({ remainingMinutes }) => ({
      title: assignment.title,
      remainingMinutes,
    })),
  };
}

export async function generateStudyPlan(
  assignments: UpcomingAssignment[],
): Promise<GeneratedPlan> {
  const plan = await requestPlan(assignments);
  const titleById = new Map(assignments.map((assignment) => [assignment.id, assignment.title]));

  return {
    sessions: plan.sessions.map(({ assignmentId, start, end }) => ({
      title: titleById.get(assignmentId) ?? 'Study session',
      start,
      end,
      assignmentId,
    })),
    unplaced: plan.unplaced.map(({ assignmentId, remainingMinutes }) => ({
      title: titleById.get(assignmentId) ?? 'Assignment',
      remainingMinutes,
    })),
  };
}
