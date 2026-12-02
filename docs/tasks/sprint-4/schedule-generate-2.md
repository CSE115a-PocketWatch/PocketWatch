---
id: schedule-generate-2
story: 3.2
sprint: 4
assignee: arshyg
estimate_hours: 3
---

# Generate the study schedule from saved study preferences

## Description

For user story 3.2: makes the draft study plan follow the student's saved study preferences (available days and hours, session length, and daily study limit) instead of fixed defaults.

Includes loading the signed-in student's saved preferences in POST /schedule/generate, using the same defaults as the preferences table when nothing is saved, registering the preferences routes in the app, and automated tests. Loading assignments from the database, saving the draft, overriding limits when work doesn't fit, changing the /schedule/free-slots route, and frontend pages are out of scope.

## Specs

- POST /schedule/generate loads the signed-in student's saved study preferences through PreferencesService.
- Free time only falls on the saved availableDays (1 = Monday to 7 = Sunday), between the saved startTime and endTime, in the Google Calendar time zone.
- Sessions are at most the saved sessionLengthMinutes, and at least 30 minutes (or the session length, if it's shorter).
- Each day has at most the saved dailyStudyLimitMinutes of study.
- Breaks between sessions stay at 10 minutes.
- If the student hasn't saved preferences, use the preferences table defaults: Monday to Friday, 09:00 to 21:00, 60 minute sessions, and 240 minutes per day.
- The request body, response shape, and 400, 401, and 502 cases stay the same as schedule-generate-1.
- Register PreferencesModule in AppModule so GET and PUT /preferences are reachable in the running app, and export PreferencesService so the scheduling module can use it.
- Add tests to apps/api/src/scheduling/schedule-generate.test.ts, prefixing every new test name with "schedule-generate-2 ".

## Requirements

- Reuse PreferencesService, findFreeSlots, and placeSessions; don't rewrite their logic.
- Don't change the database schema or add dependencies.
- Don't change the behavior of the /preferences or /schedule/free-slots routes.
- Tests shouldn't need a real Google account, a database, or network access.
- Existing backend tests, typecheck, and build must continue to pass.

## Acceptance criteria

1. Sessions are only placed on the student's saved available days, between their saved start and end times.
2. Sessions are no longer than the saved session length, and each day's total is at most the saved daily study limit.
3. A student with no saved preferences gets a schedule using the defaults: Monday to Friday, 09:00 to 21:00, 60 minute sessions, 240 minutes per day.
4. PreferencesModule is registered in AppModule, so the preferences routes are part of the running app.
5. Invalid requests still return 400, and missing sign-in or Google access still returns 401.
