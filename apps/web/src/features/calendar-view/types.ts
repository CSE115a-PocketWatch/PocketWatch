// Same shape as SchedulingAssignment in packages/contracts.
export interface NewAssignment {
  title: string;
  deadline: string;
  estimatedMinutes: number;
}

export interface UpcomingAssignment extends NewAssignment {
  // The database id from the assignments API (a string like "clx8f...").
  id: string;
  // Minutes already studied. Comes from study sessions later; 0 for now.
  completedMinutes?: number;
}

// A study session the scheduler suggests for an assignment. Times are ISO strings.
export interface SuggestedSession {
  title: string;
  start: string;
  end: string;
  // Which assignment the session is for, so its sessions can be removed when it's
  // edited or deleted and its added time isn't scheduled again.
  assignmentId?: UpcomingAssignment['id'];
}

// A time the student is already busy in Google Calendar. Times are ISO strings.
// The API sends only times, never event titles or details.
export interface BusyTime {
  start: string;
  end: string;
}

export const DAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;

export const HOURS_IN_DAY = 24;
