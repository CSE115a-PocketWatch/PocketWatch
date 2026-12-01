---
id: assignment-crud-2
story: 3.2
sprint: 4
assignee: jenitasj
estimate_hours: 4
---

# Retrieve, edit, and delete an individual assignment

## Description

Supports story 3.2 by allowing students to retrieve and maintain
the assignment information used to generate study plans.

Includes protected get-one, partial-update, and delete endpoints,
ownership checks, input validation, and automated HTTP tests.
Creating and listing assignments, frontend changes, schedule
regeneration, and Google Calendar changes are out of scope.

## Specs

- Add AssignmentsModule, AssignmentsController, and AssignmentsService
  under apps/api/src/assignments and register the module in AppModule.
- Protect all assignment routes with the existing SessionGuard.
- Obtain the user ID through CurrentUser, never from request input.
- GET /assignments/:id returns HTTP 200 and the user's assignment.
- PATCH /assignments/:id accepts a partial update and returns
  HTTP 200 with the updated assignment.
- Accept updates to title, description, deadline, estimatedMinutes,
  priority, and status using the shared UpdateAssignmentSchema.
- Preserve fields omitted from a partial update.
- Allow description to be cleared with null.
- Return HTTP 400 for invalid or empty updates, without writing changes.
- Strip unsupported fields using the shared schema. They must never
  change id, userId, createdAt, or updatedAt directly.
- A payload containing only unsupported fields returns HTTP 400.
- Return assignment data containing id, title, description, deadline,
  estimatedMinutes, priority, and status.
- Serialize deadlines as ISO date-time strings in UTC.
- DELETE /assignments/:id returns HTTP 204 with no response body.
- Successful deletion removes the assignment from subsequent retrieval.
- All three endpoints return HTTP 404 for nonexistent assignments
  and assignments owned by another user.
- Ownership must be included in database read, update, and delete
  conditions, preventing changes to another user's assignment.
- Missing, invalid, and expired sessions return HTTP 401.
- Add tests in apps/api/tests/assignment-crud.test.mjs.
- Exercise the real HTTP controller, SessionGuard, and service with
  isolated substitutes for database and session lookup dependencies.
- Prefix every test name with "assignment-crud-2 ".
- Run tests using pnpm --filter @pocket-watch/api test.

## Requirements

- Reuse the existing Assignment model, PrismaService, authentication,
  and shared UpdateAssignmentSchema.
- Do not create another assignment table or change the database schema.
- Do not add assignment creation or list endpoints in this task.
- Do not expose Google tokens or session data.
- Keep shared validation usable by both frontend and backend.
- Ensure shared-schema imports work when running compiled backend code.
- Existing tests, backend typecheck, and build must continue to pass.

## Acceptance criteria

1. An authenticated user can retrieve their assignment with HTTP 200
   and the documented response fields.
2. A valid partial update returns HTTP 200, persists accepted changes,
   and preserves omitted fields.
3. Setting description to null clears the saved description.
4. Invalid and empty updates return HTTP 400 without changing data.
5. Unsupported fields cannot change assignment identity or ownership;
   updates containing only unsupported fields return HTTP 400.
6. Deleting an owned assignment returns HTTP 204 with an empty body,
   and subsequent retrieval returns HTTP 404.
7. GET, PATCH, and DELETE return HTTP 404 for missing assignments
   or another user's assignments, leaving other users' data unchanged.
8. Missing, invalid, and expired sessions receive HTTP 401 on
   all three endpoints without changing assignment data.
9. Offset deadlines are saved and returned as the equivalent UTC
   date-time, and the response matches the shared assignment schema.
