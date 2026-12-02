# AGENTS.md

Instructions for AI coding agents working in this repo. Humans: see README.md.

## Project

Pocket Watch: a web app that helps students schedule study sessions. Users add assignments
(deadline + estimated time), set availability and study limits, generate a draft study plan,
edit it, and export finalized sessions to Google Calendar.

Full design: `docs/design-doc.md`. Current sprint: `docs/sprints/`.

## Stack

- Monorepo: pnpm workspaces + Turborepo
- `apps/web`: Next.js (App Router), React, TypeScript, Tailwind
- `apps/api`: NestJS, TypeScript, REST
- `packages/contracts`: shared Zod schemas and TypeScript types
- Database: PostgreSQL via Prisma
- Integration: Google OAuth 2.0 + Google Calendar API v3 (`googleapis`)

## Commands

- Install: `pnpm install` (repo root)
- Run everything: `pnpm dev`
- Build: `pnpm build`
- Lint: `pnpm lint`
- Test: `pnpm test`
- Run one app: `pnpm --filter web dev` / `pnpm --filter api dev`
- DB migration: `pnpm --filter api prisma migrate dev --name <change>`

Run lint and tests before calling a task done.

## Do not

- Commit secrets. Real values go in `.env` (gitignored); add new variable names to `.env.example`.
- Add dependencies without saying why in the PR description.
- Build anything listed as out of scope in the design doc.
- Edit files under `docs/` unless the task asks for it.

## Git

- Branch per task: `<initials>/<short-description>`, e.g. `ak/assignment-crud`.
- Small PRs tied to one user story task; reference the task in the PR title.
- Never push directly to `main`.

### Course sprint task workflow

For course sprint work, follow the spec-first process in the [CSE 115A sprint task specifications](https://github.com/scottyUX/Software-engineering-in-the-age-of-ai/blob/main/resources/cse115a-sprint-task-specifications.md):

- Each sprint task is a distinct, observable user-facing slice estimated at 2 or more hours and small enough for one person to finish within 2 to 3 days including review. Use each task ID once across the team's repository, and own two different tasks per sprint.
- Before implementation, create docs/tasks/sprint-N/<task-id>.md. Include front matter for id, story, sprint, assignee, and estimate_hours, followed in order by Description, Specs, Requirements, and numbered, pass/fail Acceptance criteria. State scope, out-of-scope behavior, edge cases, constraints, and every interface the tests touch.
- Start a task branch from an up-to-date main named task/<task-id>. The first commit contains only the task file and is named <task-id>: task spec. Tag it <task-id>-base and push the branch and tag before writing implementation code. Never amend, rebase, or force-push the tagged spec commit.
- The spec-only base commit message is <task-id>: task spec. Later implementation commits follow the Commit messages format below and stay scoped to that task.
- Implement and test on that branch. Add at least one committed test for every acceptance criterion; start every task test name with the task ID. Do not weaken tests to make implementation pass.
- Open one reviewed PR per task, titled <task-id>: <title>. Its docs/tasks/ changes contain only that task file. Confirm the spec is the branch's first commit and merge only after task and existing tests pass.
- After merge, tag the merge commit <task-id>-done and push the tag before submitting in Repo Metrics. Never move a base tag that belongs to someone else's task ID.

### Commit messages

Format: `<type>(<scope>): <summary>`

- **type**: `feat` (new feature), `fix` (bug fix), `test`, `docs`, `refactor`,
  `style` (formatting only), `chore` (config, dependencies, tooling)
- **scope**: `web`, `api`, `contracts`, `db`, `docs`, or `repo` for root config
- **summary**: imperative, lowercase, no period, under ~60 characters

Examples:
- `feat(api): add assignment create endpoint`
- `fix(web): prevent submitting assignment with past deadline`
- `test(api): cover scheduling with zero availability`
- `chore(repo): add turbo and pnpm workspace config`
- `docs: add sprint 1 plan`

One logical change per commit. Don't mix a feature and unrelated formatting in one commit.