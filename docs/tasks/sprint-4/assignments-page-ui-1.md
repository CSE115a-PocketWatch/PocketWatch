---
id: assignments-page-ui-1
story: 2.2
sprint: 4
assignee: vmuchukota
estimate_hours: 3
---

# Show all assignments on the Assignments page grouped by due date

## Description
Serves story 2.2 (add/edit/delete assignments with deadlines and time estimates). The Assignments
page currently reuses the dashboard's narrow Upcoming Tasks sidebar. This task replaces it with a
full-width list of every assignment, grouped into Overdue, This week, and Later, with Add, Edit, and
Delete.

Out of scope: backend or database changes, marking assignments done, priority, description,
filtering or searching, tracking completed study time (it stays 0), and the Calendar page.

## Specs
- `/assignments` renders `CalendarDashboard` with `view="assignments"`, which shows `AssignmentsList`
  (`apps/web/src/features/calendar-view/components/AssignmentsList.tsx`) instead of the Upcoming
  Tasks sidebar and the week calendar.
- The page shows how many assignments there are ("1 assignment", "5 assignments") and a
  "+ Add assignment" button that opens the add form with a "Save assignment" button.
- Assignments are grouped by deadline, in the browser's local time:
  - Overdue: before now
  - This week: from now until Sunday 11:59 PM of the current week
  - Later: after that
- Each group has the heading "{group} ({count})" and a table named by that heading, with the
  columns Assignment, Due, Estimated time, and Study time, plus Edit and Delete buttons. Rows are
  sorted by due date, earliest first.
- Estimated time is shown in hours ("1.5 hours", "1 hour"). Study time uses the existing format
  ("0 of 1.5 hours").
- Groups with no assignments are hidden. With no assignments at all, the page shows
  "No assignments yet. Add one to get started."
- "Edit {title}" opens the existing Edit assignment form filled in. "Delete {title}" opens the
  existing delete confirmation. Saving and deleting use the existing assignments API.
- Tests live in `apps/web/src/features/calendar-view/AssignmentsPage.test.tsx`, fix the current
  date, and start every test name with "assignments-page-ui-1 ".

## Requirements
- Frontend only: no backend, database, or `packages/contracts` changes.
- Reuse `AssignmentForm`, `DeleteAssignmentDialog`, `formatDueDate`, and the study-time helpers.
- Remove the duplicated copy of the stylesheet at the end of `calendar-view.css`, which overrides
  the assignments layout.
- The Calendar page must keep working as before. Existing web tests, lint, typecheck, and build
  must keep passing.

## Acceptance criteria
1. Assignments are grouped into Overdue, This week, and Later, each sorted by due date, and the
   page shows how many assignments there are. An assignment due 12:30 AM Monday is in Later.
2. Each row shows the title, due date, estimated time in hours, and study time.
3. Empty groups are hidden, and the page shows "No assignments yet. Add one to get started." when
   there are none.
4. The Assignments page does not show the Upcoming Tasks sidebar or the week calendar.
5. "+ Add assignment" opens the add form with a "Save assignment" button.
6. Edit opens the edit form filled in with that assignment, and Delete opens the delete
   confirmation.