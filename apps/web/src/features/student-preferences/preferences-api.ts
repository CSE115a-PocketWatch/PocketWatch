import type { StudentPreferences } from './types';

// Thrown when the user isn't signed in (401), so the page can send them to /login.
export class UnauthorizedError extends Error {}

// Checks the API data has every field the form needs, and keeps only those.
// (The API also sends extra fields like id and userId that the form doesn't use.)
function toPreferences(data: unknown): StudentPreferences {
  const value = data as Partial<StudentPreferences>;

  if (
    typeof value.dailyStudyLimitMinutes !== 'number' ||
    typeof value.sessionLengthMinutes !== 'number' ||
    !Array.isArray(value.availableDays) ||
    typeof value.startTime !== 'string' ||
    typeof value.endTime !== 'string'
  ) {
    throw new Error('Preferences response is missing fields');
  }

  return {
    dailyStudyLimitMinutes: value.dailyStudyLimitMinutes,
    sessionLengthMinutes: value.sessionLengthMinutes,
    availableDays: value.availableDays,
    startTime: value.startTime,
    endTime: value.endTime,
  };
}

// Shared by load and save: checks the status code, then reads the body.
async function readResponse(response: Response): Promise<StudentPreferences | null> {
  if (response.status === 401) {
    throw new UnauthorizedError();
  }

  if (!response.ok) {
    throw new Error(`Preferences request failed (${response.status})`);
  }

  // An empty body means the student hasn't saved preferences yet.
  const text = await response.text();
  if (!text || text === 'null') {
    return null;
  }

  return toPreferences(JSON.parse(text));
}

// GET the signed-in student's saved preferences (null if none saved yet).
export async function loadPreferences(): Promise<StudentPreferences | null> {
  const response = await fetch('/api/preferences', { credentials: 'include' });
  return readResponse(response);
}

// PUT new preferences and return what the API saved.
export async function savePreferences(
  preferences: StudentPreferences,
): Promise<StudentPreferences | null> {
  const response = await fetch('/api/preferences', {
    method: 'PUT',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(preferences),
  });
  return readResponse(response);
}
