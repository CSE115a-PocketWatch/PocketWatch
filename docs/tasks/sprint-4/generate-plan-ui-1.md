---
id: generate-plan-ui-1
story: 3.2
sprint: 4
assignee: vmuchukota
estimate_hours: 5
---

# Show suggested work sessions when an assignment is added

## Description
Serves story 3.2 (generate a study plan from my assignments and free time). When a student fills in
the add-assignment form and clicks "Generate work sessions", the dashboard asks the scheduler
(`POST /schedule/generate`, from schedule-generate-1) for study sessions before the due date. If
sessions fit, the assignment is added and the suggested sessions appear in a banner and on the week
grid. If they can't be generated, the form stays open and says why.

Out of scope: the "Add to calendar" and "Try another time" buttons, showing existing Google Calendar
events on the grid, saving draft sessions (study-sessions-1), moving or editing sessions
(edit-sessions-ui-1), the doesn't-fit dialog for work that only partly fits (fit-overrides-ui-1),
switching weeks, using saved study preferences (schedule-generate-2), and backend changes.

## Specs
- Add `generateSessions(assignment)` in `apps/web/src/features/calendar-view/schedule-api.ts`. It
  sends `POST /api/schedule/generate` with the session cookie (`credentials: 'include'`) and the body
  `{ assignments: [{ id, deadline, estimatedMinutes }] }` for the new assignment, and returns the
  response's `sessions`. The new assignment isn't saved yet, so `id` is a temporary string (for
  example `"new-assignment"`).
- Clicking "Generate work sessions" runs the form's validation first (calendar-view-1). An invalid
  form never calls the API.
- A valid form calls the API once. The button is disabled until the response arrives.
- If the response has at least one session:
  - The dialog closes and the assignment is added to Upcoming Tasks, as before.
  - The week label and Edit View button are replaced by a "Suggested work sessions" banner listing
    each session, earliest first, as "{weekday} {MM/DD}: {start} - {end}" in the browser's local
    time zone, e.g. "Monday 11/09: 1:30 PM - 2:30 PM".
  - Each session in the displayed week appears as a block in its day's column, starting at its
    start time, with a height matching its length. Its accessible name is
    "Suggested session for {title}: {weekday} {MM/DD}: {start} - {end}". Sessions outside the
    displayed week appear only in the banner list.
  - A "Dismiss" button hides the banner and the blocks and shows the week label again.
- If the response has no sessions, the form stays open, nothing is added, and it shows
  "Can't generate work sessions: there isn't enough free time before the due date."
- If the API returns 401, the form stays open and shows "Sign in with Google to generate work sessions."
- Any other failure (another error status or a network error) keeps the form open and shows
  "Couldn't generate work sessions. Please try again."
- Generating for another assignment replaces the previous suggestions.
- Tests live in `apps/web/src/features/calendar-view/GeneratePlan.test.tsx`, mock `fetch`, and fix
  the current date. Every test name starts with "generate-plan-ui-1 ".

## Requirements
- Reuse `AssignmentForm`, `WeekGrid`, and `calendar-view.css`. Add no dependencies.
- Call the API through the existing `/api` proxy. Do not change backend code, the database, or
  `packages/contracts`.
- Send assignment ids as strings, as the endpoint requires.
- Do not save suggested sessions anywhere.
- Tests use no real services: `fetch` is mocked, including in existing tests that submit the Add form.
- Existing web tests, lint, typecheck, and build must keep passing.

## Acceptance criteria
1. Submitting a valid Add form sends one `POST /api/schedule/generate` request with the new
   assignment's deadline and estimated minutes; an invalid form sends none.
2. The Generate work sessions button is disabled while the request is in progress.
3. When sessions are returned, the dialog closes, the assignment appears in Upcoming Tasks, and the
   banner lists every session in "{weekday} {MM/DD}: {start} - {end}" format, earliest first.
4. Each returned session in the displayed week appears as a block in the correct day column, at its
   start time, with a height matching its length.
5. When no sessions are returned, the form stays open with "Can't generate work sessions: there
   isn't enough free time before the due date." and the assignment is not added.
6. A 401 response shows "Sign in with Google to generate work sessions."; any other failure shows
   "Couldn't generate work sessions. Please try again."; in both cases the form stays open and the
   assignment is not added.
7. Dismiss hides the banner and session blocks and shows the week label again.
