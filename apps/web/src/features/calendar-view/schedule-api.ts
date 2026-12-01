import type { NewAssignment } from './types';

// The assignment isn't saved yet when sessions are generated, so it has no real id.
// The endpoint only uses the id to match sessions back to the assignment.
const NEW_ASSIGNMENT_ID = 'new-assignment';

// Thrown when the user isn't signed in with Google (401).
export class UnauthorizedError extends Error {}

export interface SessionTimes {
  start: string;
  end: string;
}

function isSessionTimes(value: unknown): value is SessionTimes {
  const session = value as Partial<SessionTimes> | null;

  return (
    typeof session?.start === 'string' &&
    typeof session.end === 'string' &&
    !Number.isNaN(Date.parse(session.start)) &&
    !Number.isNaN(Date.parse(session.end))
  );
}

// Asks the scheduler for study sessions before the assignment's deadline.
// Returns an empty list when no free time fits.
export async function generateSessions(assignment: NewAssignment): Promise<SessionTimes[]> {
  const response = await fetch('/api/schedule/generate', {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      assignments: [
        {
          id: NEW_ASSIGNMENT_ID,
          deadline: assignment.deadline,
          estimatedMinutes: assignment.estimatedMinutes,
        },
      ],
    }),
  });

  if (response.status === 401) {
    throw new UnauthorizedError();
  }

  if (!response.ok) {
    throw new Error(`Generate request failed (${response.status})`);
  }

  const data = (await response.json()) as { sessions?: unknown } | null;
  const sessions = data?.sessions;

  if (!Array.isArray(sessions) || !sessions.every(isSessionTimes)) {
    throw new Error('Generate response is missing sessions');
  }

  return sessions.map(({ start, end }) => ({ start, end }));
}
