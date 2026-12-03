---
id: assignment-crud-1
story: 2.2
sprint: 4
assignee: arshyg
estimate_hours: 4
---

# Save and list a student's assignments

## Description

For user story 2.2: lets a signed-in student save assignments and see the ones they've saved.

Includes signed-in API routes to create an assignment and to list the student's assignments, plus automated tests. Editing and deleting assignments (assignment-crud-2), changing an assignment's status, connecting the frontend form, and having schedule generation read assignments from the database are out of scope.

## Specs

- Add POST /assignments and GET /assignments to the existing AssignmentsController and AssignmentsService (from assignment-crud-2), protected by SessionGuard.
- POST /assignments takes a title, a deadline with a time zone, estimatedMinutes, and an optional description and priority. Priority defaults to medium and status starts as todo.
- Validate the body with the shared CreateAssignmentSchema from packages/contracts: title 1 to 200 characters after trimming, description up to 2000 characters, estimatedMinutes a whole number from 1 to 10000, and priority one of low, medium, or high.
- POST returns 201 with the saved assignment: id, title, description (null if not given), deadline (UTC), estimatedMinutes, priority, and status.
- The assignment always belongs to the signed-in student. A userId, id, or status sent in the body is ignored.
- GET /assignments returns only the signed-in student's assignments, sorted by deadline (soonest first), in the same shape. It returns an empty list if they have none.
- An invalid body returns 400 with the validation issues (each naming its field), without saving anything.
- 401 when not signed in.
- Add tests in apps/api/tests/assignment-create-list.test.mjs, prefixing every test name with "assignment-crud-1 ".

## Requirements

- Reuse the existing Assignment table, AssignmentsModule, and CreateAssignmentSchema; don't change the database schema.
- Don't add new dependencies.
- Tests shouldn't need a real database, Google account, or network access.
- Never return another student's assignments or the userId.
- Don't change existing routes' behavior.
- Existing backend tests, typecheck, and build must continue to pass.

## Acceptance criteria

1. POST /assignments with a valid body saves the assignment for the signed-in student and returns 201 with the saved assignment, priority defaulting to medium and status to todo.
2. GET /assignments returns only the signed-in student's assignments, sorted by deadline, or an empty list if they have none.
3. A userId, id, or status in the POST body is ignored; the assignment belongs to the signed-in student.
4. An invalid body (missing or too long title, deadline without a time zone, estimate that isn't a whole number from 1 to 10000, unknown priority) returns 400.
5. A request without a valid session returns 401.
