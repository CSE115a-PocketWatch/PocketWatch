import type { NewAssignment, UpcomingAssignment } from './types';

// Used when the user isn't signed in, so we can send them to the login page.
export class UnauthorizedError extends Error {}

// Makes sure the assignment has the fields we need, and keeps only those.
function toAssignment(data: unknown): UpcomingAssignment {
  const value = data as Partial<UpcomingAssignment>;

  if (
    typeof value.id !== 'string' ||
    typeof value.title !== 'string' ||
    typeof value.deadline !== 'string' ||
    typeof value.estimatedMinutes !== 'number'
  ) {
    throw new Error('Assignment response is missing fields');
  }

  return {
    id: value.id,
    title: value.title,
    deadline: value.deadline,
    estimatedMinutes: value.estimatedMinutes,
  };
}

// Throws an error if the request didn't work.
function checkResponse(response: Response): void {
  if (response.status === 401) {
    throw new UnauthorizedError();
  }

  if (!response.ok) {
    throw new Error(`Assignments request failed (${response.status})`);
  }
}

// Gets all of the user's assignments.
export async function loadAssignments(): Promise<UpcomingAssignment[]> {
  const response = await fetch('/api/assignments', { credentials: 'include' });
  checkResponse(response);

  const data: unknown = await response.json();
  if (!Array.isArray(data)) {
    throw new Error('Expected a list of assignments');
  }

  return data.map(toAssignment);
}

// Saves a new assignment and returns it with its new id.
export async function createAssignment(assignment: NewAssignment): Promise<UpcomingAssignment> {
  const response = await fetch('/api/assignments', {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      title: assignment.title,
      deadline: assignment.deadline,
      estimatedMinutes: assignment.estimatedMinutes,
    }),
  });
  checkResponse(response);

  return toAssignment(await response.json());
}

// Deletes an assignment.
export async function deleteAssignment(id: UpcomingAssignment['id']): Promise<void> {
  const response = await fetch(`/api/assignments/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    credentials: 'include',
  });
  checkResponse(response);
}
