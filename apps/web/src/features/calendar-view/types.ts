// Same shape as SchedulingAssignment in packages/contracts, so this can be
// sent to the backend once assignment saving is built.
export interface NewAssignment {
  title: string;
  deadline: string;
  estimatedMinutes: number;
}

export interface UpcomingAssignment extends NewAssignment {
  id: number;
  // Minutes already studied. Comes from study sessions later; 0 for now.
  completedMinutes?: number;
}

// A study session the scheduler suggests for an assignment. Times are ISO strings.
export interface SuggestedSession {
  title: string;
  start: string;
  end: string;
}

export const DAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;

export const HOURS_IN_DAY = 24;
