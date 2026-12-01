// The same error the scheduler API throws on a 401, so the dashboard can
// handle both the same way.
import { UnauthorizedError } from './schedule-api';
import type { BusyTime } from './types';

function isBusyTime(value: unknown): value is BusyTime {
  const busyTime = value as Partial<BusyTime> | null;

  return (
    typeof busyTime?.start === 'string' &&
    typeof busyTime.end === 'string' &&
    !Number.isNaN(Date.parse(busyTime.start)) &&
    !Number.isNaN(Date.parse(busyTime.end))
  );
}

// Loads when the signed-in student is busy in Google Calendar between `from` and `to`.
export async function loadBusyTimes(from: Date, to: Date): Promise<BusyTime[]> {
  const query = new URLSearchParams({ from: from.toISOString(), to: to.toISOString() });
  const response = await fetch(`/api/calendar/busy?${query}`, { credentials: 'include' });

  if (response.status === 401) {
    throw new UnauthorizedError();
  }

  if (!response.ok) {
    throw new Error(`Busy times request failed (${response.status})`);
  }

  const data = (await response.json()) as { busy?: unknown } | null;
  const busy = data?.busy;

  if (!Array.isArray(busy) || !busy.every(isBusyTime)) {
    throw new Error('Busy times response is missing busy times');
  }

  return busy.map(({ start, end }) => ({ start, end }));
}
