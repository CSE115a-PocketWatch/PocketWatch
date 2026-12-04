# Coding Standards

## Stack and repo layout

PocketWatch is a TypeScript monorepo managed with pnpm workspaces. All code lives in one of three packages.

| Package | Purpose | Tech |
| --- | --- | --- |
| `apps/web` | Student-facing web app | Next.js (App router), React, Tailwind |
| `apps/api` | REST API | NestJS, Prisma, PostgreSQL |
| `packages/contracts` | Types and validation shared by Web and API | Zod |

- Run commands from the repo root: `pnpm install`, `pnpm dev:web`, `pnpm dev:api`, `pnpm build`, `pnpm lint`, `pnpm test`, `pnpm typecheck`.
- Use the Node version in `.nvmrc`.
- The design doc (`docs/design-doc.md`) defines scope. Do not build anything it lists as out of scope.

## TypeScript and code style

All code is TypeScript with strict type checking, and Prettier settles formatting.

- **Formatting:** Prettier with the repo `.prettierr.json`: 2-space indent, single quotes, semicolons, trailing commas, 100-character lines, LF line endings. Run `pnpm format` before committing.
- **Linting:** ESLint (the Next.js config in `apps/web`). Fix lint errors; do not disable rules without a comment explaining why.
- **Types:** no `any`. Treat outside input as `unknown` and validate it before use. Export types next to the code that owns them.
- **Naming:** `camelCase` for variables and functions, `PascalCase` for types, classes and React components, `UPPER_SNAKE_CASE` for constants. File names are `kebab-case.ts`, except React components (`PreferencesForm.tsx`).
- **Functions:** small and single-purpose. Prefer pure functions for logic, like scheduling, so it can be tested without a server.
- **Comments:** a short comment above each function or non-obvious block explains why, in plain English. No commented-out code.
- **Dates and times:** store and send instants as ISO 8601 strings with a time zone (`Z` or an offset). Do local-time math in the user's Google Calendar time zone.

## Backend (NestJS)

The API is organized by feature, with thin controllers and logic in services or plain functions.

- **Modules by feature:** `auth`, `scheduling`, `integrations/google-calendar`, and so on. Each has its own module, controller and service.
- **Controllers** only parse input, call a service, and return the result. Business logic lives in services or pure functions.
- **ESM imports:** relative imports end in `.js` (`import { x } from './free-slots.js'`).
- **Routes:** REST, plural nouns, grouped by controller prefix (`GET /schedule/free-slots`, `POST /schedule/generate`).
- **Auth:** protect user routes with `@UseGuards(SessionGuard)` and get the user with `@CurrentUser()`. Never trust a user id sent in the request.
- **Validation:** reject bad input with 400 `BadRequestException` and a clear message. Use the Zod schemas from `packages/contracts` where they exist.
- **Errors:** 401 when not signed in or Google access is missing, 404 when a resource is not found, 502 when Google fails. Never return stack traces or raw Google errors.
- **Database:** access Postgres only through Prisma. Schema changes go through a migration (`pnpm --filter @pocket-watch/api prisma migrate dev --name <change>`).
- **Privacy:** return only what the client needs. For example, busy times return start and end, never event titles.

## Frontend (Next.js)

The web app uses the App Router, with pages in `app/` and feature code in `features/`.

- **Pages** go in `src/app/<route>/page.tsx` and stay small: they compose feature components.
- **Features** go in `src/features/<feature>/`, holding `components/`, `types.ts`, styles and tests (see `features/student-preferences`).
- **Components** are function components with typed props. Use one component per file.
- **Styling:** Tailwind utility classes. Use a feature CSS file only when Tailwind is not enough.
- **API calls** send the session cookie (`credentials: 'include'`) and handle loading, empty and error states, including a 401 that sends the user to sign in.
- **Forms** validate on the client for quick feedback. The API still validates everything.
- **Accessibility:** every input has a label, buttons are real `<button>` elements, and the app works with the keyboard.

## Testing

Every task ships with automated tests that prove its acceptance criteria, and CI runs them on every PR.

- **Tools:** Vitest for both apps. React Testing Library for components.
- **Location:** tests sit next to the code as `<name>.test.ts` or `<name>.test.tsx`.
- **Naming:** every test name starts with the task id, for example `it('free-slots-1 skips days the student is unavailable', …)`.
- **Coverage:** at least one test per acceptance criterion, plus edge cases (empty input, boundaries, time zone and daylight saving changes).
- **No real services:** mock `googleapis` and fake `AuthService` and the database. Fake the clock (`vi.useFakeTimers`) when a test depends on the current time.
- **Route tests** start the Nest app on a random port and send real HTTP requests, checking status codes and response bodies.
- **CI:** GitHub Actions runs typecheck, tests and build for backend and frontend on every PR to `main`. A red check blocks merging.

## Git, branches, commits and PRs

Each task gets one branch and one small PR, and the history is never rewritten.

- **Branches:** `task/<task-id>`, created from an up-to-date `main`.
- **First commit:** the task spec only, tagged `<task-id>-base`.
- **Commit messages:** `<task-id>: <summary>`, imperative and lowercase, under about 60 characters, for example `free-slots-1: add free slots route`. One logical change per commit; keep tests and code in separate commits where practical.
- **History:** no amend, rebase or force-push after pushing. Bring in `main` with a merge.
- **PRs:** title `<task-id>: <title>`, the PR template filled in, scoped to one task, and reviewed by at least one teammate before merge.
- **Main:** never push directly to `main`. After merge, tag the merge commit `<task-id>-done`.

## Security and secrets

Secrets never enter the repo, and user data is protected at rest and in responses.

- Real values go in `.env`, which is gitignored. Add every new variable name, with no value, to `.env.example`.
- Google refresh tokens are encrypted before they are stored (`token-crypto.ts`).
- Sessions use an HTTP-only cookie. Expired sessions are cleaned up.
- Request only the Google OAuth scopes the feature needs.
- Never log tokens, cookies or calendar event details.
- New dependencies must be justified in the PR description.
