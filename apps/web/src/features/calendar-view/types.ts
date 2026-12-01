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

export const DAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;

export const HOURS_IN_DAY = 24;
