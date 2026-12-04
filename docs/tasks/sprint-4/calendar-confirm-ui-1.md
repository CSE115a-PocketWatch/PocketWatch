---
id: calendar-confirm-ui-1
story: 3.3
sprint: 4
assignee: vmuchukota
estimate_hours: 6
---

# Confirm suggested study sessions and match the calendar and preferences pages to the design

## Description
Serves story 3.3 (review and finalize my study plan), and story 3.1 (set my study preferences) for
the preferences page. Right now, generated study sessions go on the calendar as soon as they are
generated. This task keeps them as suggestions until the student clicks "Add to calendar", following
the Dashboard v2 "Generated Sessions" design. It also restyles the calendar page (header gap, week
bar, sidebar) and the Study Preferences page to match the Figma.

Out of scope: saving added sessions to the database or Google Calendar (there is no backend for this
yet, so added sessions last until the page is reloaded), suggesting different times for the same
inputs (the scheduler always returns the same times), moving or editing sessions, new preference
fields, showing durations in hours (the API stores minutes, and converting would change saved
values like 50 minutes), and backend changes.

## Specs
Calendar page:
- After generating, the "Suggested work sessions" banner lists the sessions and has two buttons:
  "Add to calendar" (green #5B9F8B with white text) and "Try another time" (white with dark green
  #366F5D text and border).
- Suggested sessions appear on the grid as dark green (#366F5D) blocks with white titles and a
  dashed outline, named "Suggested session for {title}: {weekday} {MM/DD}: {start} - {end}". Added
  sessions are the same green without the dashed outline.
- "Add to calendar" closes the banner, shows the week bar again, and keeps each session in the same
  day and time as an added session named "Study session for {title}: {weekday} {MM/DD}: {start} -
  {end}".
- "Try another time" removes the suggested sessions without adding any, closes the banner, and shows
  "Not these times? Change your preferences, then generate again." with a link to
  `/profile/preferences`, followed by "Added sessions aren't saved yet, so leaving this page clears
  them."
- Generating again replaces the suggestions and keeps sessions that were already added. "Generate
  study plan" only asks the scheduler for each assignment's time that isn't already added; if no
  time is left, it shows "All your assignments already have study sessions on the calendar."
- Editing or deleting an assignment removes its suggested and added sessions.
- Added sessions stay when moving between weeks with the week arrows. They are not saved yet, so
  they are cleared when the student leaves or reloads the page.
- While the banner is showing, it stays in the header's middle column and the "Generate study plan"
  button and week arrows stay in the right-hand column, so the calendar starts directly under the
  header with no empty gap.
- The week bar (for example "November 30 - December 6, 2026") has the background #F3E6F7. The
  Upcoming Tasks sidebar has the background #D6B5E4, and its "+" button is purple (#541C6D) with a
  white "+".

Study Preferences page (`/profile/preferences`):
- The form is a white card with a light gray (#D9D9D9) border and the title "Set Study Preferences".
- "Daily study limit" and "Study session max length" are number inputs in minutes, followed by
  "minutes", each on its own row with the label on the left and the input on the right. Values are
  loaded and saved in minutes, exactly as before.
- "Weekly availability" shows the "Start time" and "End time" inputs on one row, then the day
  buttons Mon, Tue, Wed, Thu, Fri, Sat, Sun. Selected days are mint (#E7F6F1).
- Validation and its error messages stay the same.
- The buttons are "Cancel" (purple outline) and "Save preferences and continue" (purple). A
  successful save shows "Preferences saved." and then goes to `/calendar`. "Cancel" resets the form
  to the saved values and goes to `/calendar` without saving.

Tests:
- Tests live in `apps/web/src/features/calendar-view/CalendarConfirm.test.tsx` and
  `apps/web/src/features/student-preferences/PreferencesDesign.test.tsx`, and every test name
  starts with "calendar-confirm-ui-1 ".
- Colors and layout are checked manually because the test environment does not apply CSS.

## Requirements
- Frontend only: no backend, database, or `packages/contracts` changes. The preferences API still
  sends and receives the same minutes.
- Reuse `SuggestedSessionsBanner`, `WeekGrid`, `PreferencesForm`, `ConnectedPreferencesForm`,
  `WeekdaySelector`, and `TimeRangeInput`. Add no dependencies.
- Remove the duplicated copy of the stylesheet at the end of `calendar-view.css`, which overrides
  the header styles.
- Existing preferences tests may be updated only for the new label, day, and button names, and must
  still check the same behavior.
- Existing web tests, lint, typecheck, and build must keep passing.

## Acceptance criteria
1. After generating, the banner shows "Add to calendar" and "Try another time" buttons, and the
   sessions appear as suggested blocks.
2. "Add to calendar" keeps every session in the same day and time as an added session, closes the
   banner, and shows the week bar again.
3. "Try another time" removes the suggested sessions, adds none, and shows a link to the
   preferences page.
4. Generating again replaces the suggestions and keeps sessions already added, and added sessions
   are still shown after moving to the next week and back.
5. The preferences page shows "Set Study Preferences", "Daily study limit" and "Study session max
   length" in minutes, the weekly availability times, and day buttons Mon, Tue, Wed, Thu, Fri,
   Sat, Sun.
6. "Save preferences and continue" saves the same minutes, days, and times as before and then goes
   to `/calendar`; invalid values still show an error, don't save, and stay on the page.
7. "Cancel" resets the form and goes to `/calendar` without saving.
8. Editing or deleting an assignment removes its added sessions from the calendar.
9. "Generate study plan" only asks for time that isn't already added, and when nothing is left it
   shows "All your assignments already have study sessions on the calendar." without generating.
