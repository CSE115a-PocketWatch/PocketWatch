---
id: assignments-connect-1
story: 2.2
sprint: 4
assignee: prithika-venkatesh
estimate_hours: 4
---

# Load, add, and delete assignments through the API

## Description

Serves story 2.2 by replacing the dashboard's in-browser assignment
list with the real assignments API, so assignments are saved and each
student only sees their own.

## Specs

- Add an assignments API client in
  apps/web/src/features/calendar-view/assignments-api.ts with
  functions to list, create, and delete assignments.
- List: GET /api/assignments. Create: POST /api/assignments.
  Delete: DELETE /api/assignments/:id.
- Send the session cookie with every request (credentials: 'include').
- Validate request bodies and responses with the assignment schemas
  from @pocket-watch/contracts.
- The dashboard loads assignments when it opens and shows loading,
  empty, and error states.
- Adding an assignment saves it through the API before it appears in
  Upcoming Tasks.
- Confirming delete calls the API; on failure the existing delete
  dialog shows its error and the assignment stays.
- A 401 response sends the user to /login.
- Add tests in apps/web/src/features/calendar-view/ with fetch mocked.
- Prefix every test name with "assignments-connect-1 ".

## Out of scope

- The backend endpoints (assignment-crud-1, assignment-crud-2).
- Editing assignments (assignment-edit-ui-1).

## Requirements

- Tests use no real services: fetch is mocked.
- Existing web tests, typecheck, and build must continue to pass.

## Acceptance criteria

1. The dashboard loads the signed-in user's assignments from the API.
2. A loading state shows while assignments load.
3. An error message shows if loading fails.
4. Adding an assignment sends POST /api/assignments and shows the saved assignment.
5. Confirming delete sends DELETE /api/assignments/:id and removes the assignment.
6. A failed delete shows an error and keeps the assignment.
7. A 401 response redirects to /login.
