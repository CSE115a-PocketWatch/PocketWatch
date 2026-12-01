---
id: assignment-edit-ui-1
story: 2.2
sprint: 4
assignee: vmuchukota
estimate_hours: 4
---

# Edit an existing assignment from the Upcoming Tasks list

## Description
Lets a student fix an assignment's name, due date and time, or estimated time after adding it, by opening it from the Upcoming Tasks list in the same form used to add assignments. This serves story 2.2 (add/edit/delete assignments with deadlines & time estimates). 

## Specs
This task converts the frontend side of things only: the Edit button, pre-filled edit dialog, validation, and updating the list on the page. Saving hands the change to an `onUpdateAssignnemnt` handler, the same way delete hands off to `onDeleteAssignment`. 

Out of Scope: calling `PATCH/assignment/:id`, editing description, priority, status, moving or regenerating study sessions, and any backend changes. 

- `UpcomingTasks` takes an optional `onEditClick(assignment)` prop. When it is given, each item
  shows an "Edit" button with the accessible name "Edit {title}", next to the Delete button.
- `CalendarDashboard` takes an optional `onUpdateAssignment(id, assignment)` handler, where
  `assignment` is `{ title, deadline, estimatedMinutes }`. It may return a promise.
- Clicking "Edit {title}" opens a dialog named "Edit assignment" containing `AssignmentForm`,
  filled in from that assignment:
  - "Assignment name": the title
  - "Due date" and "Due time": the deadline's date (YYYY-MM-DD) and time (HH:MM) in the
    browser's local time zone
  - "Estimated time to complete (minutes)": the estimated minutes
  - "Cancel" and "Save changes" buttons
- `AssignmentForm` takes optional `initialValues` (`{ title, deadline, estimatedMinutes }`) and
  `submitLabel` props. Without them it works as before: empty fields, due time 23:59, and a
  "Generate work sessions" button.
- The edit form uses the add form's validation rules and messages, shown in an alert:
  - blank name: "Assignment name is required."
  - missing due date or time: "Due date and time are required."
  - deadline not after the current time: "Due date must be in the future." This also applies
    when an overdue assignment is saved without changing its deadline.
  - estimated time empty, zero, negative, or fractional:
    "Estimated time must be a positive whole number of minutes."
- Saving a valid form calls `onUpdateAssignment` once with the assignment's id and
  `{ title, deadline, estimatedMinutes }`: trimmed title, ISO 8601 UTC deadline, whole minutes.
- While the save is in progress, the "Save changes" button is disabled.
- After the save succeeds, the dialog closes and the item shows the new name, due date, and
  study time. The list stays sorted by due date, earliest first. Fields the form doesn't edit
  (such as completed study time) are kept.
- If `onUpdateAssignment` throws or rejects, the dialog stays open with the alert
  "Couldn't save changes. Please try again." and the item keeps its old values.
- "Cancel" and Escape close the dialog without calling `onUpdateAssignment`. The item keeps its
  old values, and opening Edit again shows the saved values, not the abandoned edits.
- Tests live in `apps/web/src/features/calendar-view/AssignmentEdit.test.tsx`. They fix the
  current date, render `CalendarDashboard` with `initialAssignments`, and mock
  `onUpdateAssignment`. No backend is needed. Every test name starts with "assignment-edit-ui-1 ".

## Requirements
- Reuse `AssignmentForm` for editing. Do not copy it into a second form.
- Reuse the existing dialog styles in `calendar-view.css`. Add no dependencies.
- Type assignment ids as `UpcomingAssignment['id']`, not `number`, so this keeps working when
  assignments-connect-1 switches to the API's string ids.
- Do not call the API or change backend code, the database, or `packages/contracts`.
- Existing calendar-view-1, delete-confirm-1, and upcoming-tasks-study-time-1 tests must keep
  passing, along with lint, typecheck, and build.

## Acceptance criteria
1. Each Upcoming Tasks item has an Edit button named "Edit {title}".
2. Clicking Edit opens an "Edit assignment" dialog with the name, due date, due time, and
   estimated time filled in from that assignment, and Cancel and Save changes buttons.
3. Saving valid changes calls `onUpdateAssignment` once with the assignment's id, the trimmed
   title, the ISO deadline, and the estimated minutes, then closes the dialog.
4. After saving, the item shows the new name, due date, and study time, and the list is
   re-sorted by due date.
5. Saving a blank name, a past due date, or an invalid estimated time shows the matching
   validation error and does not call `onUpdateAssignment`.
6. Cancel and Escape close the dialog without calling `onUpdateAssignment`; the item keeps its
   old values, and reopening Edit shows them.
7. The Save changes button is disabled while the save is in progress.
8. If `onUpdateAssignment` fails, the dialog stays open with the error "Couldn't save changes.
   Please try again." and the item keeps its old values.