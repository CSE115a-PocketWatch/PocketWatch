---
id: calendar-busy-ui-1
story: 3.2
sprint: 4
assignee: vmuchukota
estimate_hours: 3
---

# Show Google Calendar busy times on the week grid

## Description
Serves story 3.2 (generate a study plan around my existing schedule). The scheduler already avoids
the student's Google Calendar events, but the dashboard doesn't show them, so it isn't clear why
sessions land where they do. This task loads the student's busy times for the displayed week from
`GET /calendar/busy` (from calendar-busy-times-1) and draws them as gray "Busy" blocks on the week
grid, like the "Pre-existing Event" blocks in the Dashboard v2 design.

Out of scope: event titles or details (the endpoint only returns start and end times, on purpose),
all-day events (the endpoint skips them), switching weeks, refreshing when the calendar changes, and
backend changes.

## Specs
- Add `loadBusyTimes(from, to)` in `apps/web/src/features/calendar-view/calendar-api.ts`. It sends
  `GET /api/calendar/busy?from={from}&to={to}` (UTC ISO date-times) with the session cookie
  (`credentials: 'include'`) and returns the response's `busy` list of `{ start, end }`.
- `CalendarDashboard` takes an optional `loadBusyTimes` prop. When it is given, the dashboard calls
  it once on open for the displayed week: Monday 12:00 AM to the next Monday 12:00 AM, local time.
  `/dashboard` passes the real `loadBusyTimes`. Without the prop, no request is made.
- Each busy time appears as a gray block labeled "Busy" in its day's column, starting at its start
  time, with a height matching its length (48px per hour). Its accessible name is
  "Busy: {weekday} {MM/DD}: {start} - {end}", e.g. "Busy: Tuesday 12/01: 1:00 PM - 2:00 PM".
- A busy time that crosses midnight is drawn as one block on each day it covers, each labeled with
  its own times.
- Suggested session blocks (generate-plan-ui-1) still appear alongside busy blocks.
- If loading returns 401, a note above the grid says "Sign in with Google to see your calendar."
- Any other failure shows "Couldn't load your Google Calendar." The grid still works without busy
  blocks.
- Tests live in `apps/web/src/features/calendar-view/CalendarBusy.test.tsx`, fix the current date,
  and mock `loadBusyTimes` or `fetch`. Every test name starts with "calendar-busy-ui-1 ".

## Requirements
- Reuse `WeekGrid`, `formatSessionTime`, and `calendar-view.css`. Add no dependencies.
- Call the API through the existing `/api` proxy. Do not change backend code, the database, or
  `packages/contracts`.
- Never request or show event titles or details.
- Existing web tests, lint, typecheck, and build must keep passing.

## Acceptance criteria
1. `loadBusyTimes` sends `GET /api/calendar/busy` with the given `from` and `to` and
   `credentials: 'include'`, and returns the busy times from the response.
2. On open, the dashboard requests busy times from Monday 12:00 AM to the next Monday 12:00 AM of
   the displayed week.
3. Each busy time appears as a "Busy" block in the correct day column, at its start time, with a
   height matching its length.
4. A busy time that crosses midnight appears as one block on each day it covers.
5. After generating, busy blocks and suggested session blocks are both shown.
6. A 401 shows "Sign in with Google to see your calendar."; any other failure shows "Couldn't load
   your Google Calendar."; in both cases the grid still renders.
