# Definition of Done Document

A piece of work counts as done only when every item below is true. Partly done work stays on the Scrum Board in its current column and does not count toward the sprint.

The checklist applies to every task, both frontend and backend. A user story is done when all of its tasks are done and the story-level checks pass.

**Note:** Design tasks are submitted separately, and each individual task has detailed descriptions of what it means to be completed & marked as Done.

## Task checklist

### Spec

- A task file exists at `docs/tasks/sprint-N/<task-id>.md` with front matter: `id`, `story`, `sprint`, `assignee`, `estimate_hours`.
- The task file lists: the specs, the requirements, what is out of scope, and numbered acceptance criteria.
- The spec is the first commit on branch `task/<task-id>`, tagged `<task-id>-base` and pushed before any code.

### Code and tests

- The code meets every acceptance criterion and builds nothing that is marked as out of scope.
- Every acceptance criterion has at least one automated test + every test name starts with the task id.
- Tests use no real external services: Google APIs and the database are faked or mocked.
- The code follows the Coding Standards document.
- No secrets are committed. New environment variable names are added to `.env.example`.
- Any new dependency is explained in the PR description.

### Checks

- Typecheck, tests and build pass locally (`pnpm typecheck`, `pnpm test`, `pnpm build`).
- CI is green on the PR: Backend Checks and Frontend Checks.
- Commit history rules: can’t be rewritten, no amends, rebase or force-push after pushing.

### Review and merge

- A PR is open with the title `<task-id>: <title>` and the PR template filled in.
- At least one other teammate reviewed and approved the PR. Let the team know in the group chat when you need reviewers.
- The PR is merged into `main`. Nobody pushes directly to the `main` branch.

### Tracking

- The merge commit is tagged `<task-id>-done` and the tag is pushed.
- The PR is added to Repo Metrics under your Sprint #.
- The card is moved to Done on the Scrum board.

## User story checklist

A user story is done when a student can do what the story describes in the running app, end to end.

- Every task for the story meets the task checklist.
- Frontend and backend are connected: the feature works through the UI, not only through the API.
- The story was demoed to the team on a local run with a real Google account.
- Errors are handled in the UI, for example a missing sign-in or Google being unavailable.
- The product owner accepts the story at sprint review.
