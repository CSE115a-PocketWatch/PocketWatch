const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const DAYS_IN_WEEK = 7;

// Monday (local time) of the week that contains `date`.
export function getWeekStart(date: Date): Date {
  const start = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const daysSinceMonday = (start.getDay() + 6) % DAYS_IN_WEEK;
  start.setDate(start.getDate() - daysSinceMonday);
  return start;
}

// "November 16-22, 2026", "November 30 - December 6, 2026",
// or "December 28, 2026 - January 3, 2027".
export function formatWeekRange(date: Date): string {
  const start = getWeekStart(date);
  const end = new Date(start);
  end.setDate(start.getDate() + DAYS_IN_WEEK - 1);

  const startMonth = MONTH_NAMES[start.getMonth()];
  const endMonth = MONTH_NAMES[end.getMonth()];

  if (start.getFullYear() !== end.getFullYear()) {
    return `${startMonth} ${start.getDate()}, ${start.getFullYear()} - ${endMonth} ${end.getDate()}, ${end.getFullYear()}`;
  }

  if (start.getMonth() !== end.getMonth()) {
    return `${startMonth} ${start.getDate()} - ${endMonth} ${end.getDate()}, ${end.getFullYear()}`;
  }

  return `${startMonth} ${start.getDate()}-${end.getDate()}, ${end.getFullYear()}`;
}

const WEEKDAY_NAMES = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

function padTwoDigits(value: number): string {
  return String(value).padStart(2, '0');
}

// 0 -> 12 AM, 13 -> 1 PM.
function toTwelveHourClock(hour: number) {
  return {
    hourOnClock: hour % 12 === 0 ? 12 : hour % 12,
    period: hour < 12 ? 'AM' : 'PM',
  };
}

// 0 -> "12 AM", 13 -> "1 PM".
export function formatHourLabel(hour: number): string {
  const { hourOnClock, period } = toTwelveHourClock(hour);
  return `${hourOnClock} ${period}`;
}

// 13:30 -> "1:30 PM".
function formatClockTime(date: Date): string {
  const { hourOnClock, period } = toTwelveHourClock(date.getHours());
  return `${hourOnClock}:${padTwoDigits(date.getMinutes())} ${period}`;
}

// "Thursday 11/19: 1:30 PM - 2:30 PM", in the browser's local time zone.
export function formatSessionTime(start: string, end: string): string {
  const startDate = new Date(start);
  const day = `${WEEKDAY_NAMES[startDate.getDay()]} ${padTwoDigits(startDate.getMonth() + 1)}/${padTwoDigits(startDate.getDate())}`;

  return `${day}: ${formatClockTime(startDate)} - ${formatClockTime(new Date(end))}`;
}

const dueDateFormat = new Intl.DateTimeFormat('en-US', {
  weekday: 'short',
  month: 'short',
  day: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
});

export function formatDueDate(deadline: string): string {
  return dueDateFormat.format(new Date(deadline));
}

// The same day, moved `weeks` weeks later (or earlier if negative).
export function addWeeks(date: Date, weeks: number): Date {
  const moved = new Date(date);
  moved.setDate(moved.getDate() + weeks * DAYS_IN_WEEK);
  return moved;
}
