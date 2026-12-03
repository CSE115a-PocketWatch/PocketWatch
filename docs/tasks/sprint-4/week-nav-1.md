---
id: week-nav-1
story: "2.1 View my weekly calendar"
sprint: 4
assignee: prithika-venkatesh
estimate_hours: 3
---

# week-nav-1: Navigate between weeks on the dashboard calendar

## Problem
The dashboard calendar always shows the week that contains today. There is no way
to see dates after (or before) the current week.

## What to build
- Previous week and next week buttons next to the week label.
- A "Today" button that returns to the current week.
- The week label, day columns, suggested sessions, and busy times all follow the
  week on screen.

## Acceptance criteria
- Clicking next week shows the following Monday-Sunday range in the week label.
- Clicking previous week shows the week before.
- Clicking Today returns to the week that contains today.
- Busy times are requested for the week on screen.
- Suggested sessions appear only in the week they fall in.
- Tests prefixed with week-nav-1 cover each of the above.
