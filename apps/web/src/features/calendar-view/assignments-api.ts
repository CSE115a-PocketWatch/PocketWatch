import type { NewAssignment, UpcomingAssignment } from './types';

export class UnauthorizedError extends Error {}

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

function checkResponse(response: Response): void {
  if (response.status === 401) {
    throw new UnauthorizedError();
  }

  if (!response.ok) {
    throw new Error(`Assignments request failed (${response.status})`);
  }
}

export async function loadAssignments(): Promise<UpcomingAssignment[]> {
  const response = await fetch('/api/assignments', {
    credentials: 'include',
    cache: 'no-store',
  });
  checkResponse(response);

  const data: unknown = await response.json();
  if (!Array.isArray(data)) {
    throw new Error('Expected a list of assignments');
  }

  return data.map(toAssignment);
}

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

export async function updateAssignment(
  id: UpcomingAssignment['id'],
  assignment: NewAssignment,
): Promise<void> {
  const response = await fetch(`/api/assignments/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      title: assignment.title,
      deadline: assignment.deadline,
      estimatedMinutes: assignment.estimatedMinutes,
    }),
  });
  checkResponse(response);
}

export async function deleteAssignment(id: UpcomingAssignment['id']): Promise<void> {
  const response = await fetch(`/api/assignments/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    credentials: 'include',
  });
  checkResponse(response);

  // Confirm the database-backed list no longer includes this assignment before updating the UI.
  const remainingAssignments = await loadAssignments();
  if (remainingAssignments.some((assignment) => assignment.id === id)) {
    throw new Error('Assignment deletion was not confirmed');
  }
}
