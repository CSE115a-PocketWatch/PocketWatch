import type { PlacementPreferences } from '../schedule/session-placement.js';
import type { Availability } from './availability.js';

// The study preferences that shape a schedule (the fields saved on the preferences page).
export type StudyPreferences = {
  availableDays: number[];
  startTime: string;
  endTime: string;
  sessionLengthMinutes: number;
  dailyStudyLimitMinutes: number;
};

// Used when a student hasn't saved preferences. Matches the preferences table defaults,
// so the schedule follows what the preferences page shows a new student.
export const DEFAULT_PREFERENCES: StudyPreferences = {
  availableDays: [1, 2, 3, 4, 5],
  startTime: '09:00',
  endTime: '21:00',
  sessionLengthMinutes: 60,
  dailyStudyLimitMinutes: 240,
};

// Sessions can be as short as this, so leftover work (like the last 30 minutes) still fits.
const SHORTEST_SESSION_MINUTES = 30;
const BREAK_MINUTES = 10;

// The shortest session allowed: 30 minutes, or the session length if that's shorter.
function minSessionMinutes(preferences: StudyPreferences): number {
  return Math.min(SHORTEST_SESSION_MINUTES, preferences.sessionLengthMinutes);
}

// When the student can study. Free gaps are kept down to the shortest session so they can still be used.
export function availabilityFrom(preferences: StudyPreferences): Availability {
  return {
    availableDays: preferences.availableDays,
    startTime: preferences.startTime,
    endTime: preferences.endTime,
    sessionLengthMinutes: minSessionMinutes(preferences),
  };
}

// How sessions are placed: up to the saved session length, the saved daily limit, and 10 minute breaks.
export function limitsFrom(preferences: StudyPreferences): PlacementPreferences {
  return {
    minSessionMinutes: minSessionMinutes(preferences),
    maxSessionMinutes: preferences.sessionLengthMinutes,
    maxStudyMinutesPerDay: preferences.dailyStudyLimitMinutes,
    breakMinutes: BREAK_MINUTES,
  };
}
