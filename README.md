
# PocketWatch

PocketWatch is a web application that helps students organize assignments, manage study availability, and plan study sessions around their schedules.

The goal is to integrate with Google Calendar so students can review and export study sessions alongside their existing commitments.

## Project Status

PocketWatch is currently in active development.

### Implemented

- Google OAuth sign-in and cookie-backed sessions.
- Persistent assignment creation, editing, and deletion.
- Student availability and study-limit preferences, used by schedule generation.
- Draft study plans based on Google Calendar busy times and saved preferences.
- Shared navigation between assignments, calendar, and preferences; the homepage displays the calendar, and the legacy dashboard route redirects to it.
- PostgreSQL persistence through Prisma and shared Zod contracts.

### Still in progress

- Editing, saving, and exporting generated study sessions to Google Calendar.
- Frontend checks in GitHub Actions.
## Technology Stack

| Layer | Technology |
| --- | --- |
| Frontend | Next.js, React, TypeScript |
| Styling | Tailwind CSS |
| Backend | NestJS, Node.js, TypeScript |
| Database | PostgreSQL, Prisma |
| Shared Contracts | TypeScript, Zod |
| Calendar Integration | Google Calendar API, OAuth 2.0 |
| Package Management | pnpm Workspaces |
| Version Control | Git, GitHub |
| Code Quality | ESLint, Prettier |
| CI | GitHub Actions |

## Repository Structure

```text
PocketWatch/
├── apps/
│   ├── web/                 # Next.js frontend
│   │   ├── public/
│   │   ├── src/
│   │   │   ├── app/         # App Router pages and layouts
│   │   │   ├── components/  # Reusable UI components
│   │   │   ├── config/      # Frontend configuration
│   │   │   ├── constants/   # Frontend constants
│   │   │   ├── features/    # Feature-specific code
│   │   │   ├── hooks/       # Custom React hooks
│   │   │   ├── lib/         # Frontend utilities
│   │   │   ├── services/    # API communication
│   │   │   └── types/       # Frontend types
│   │   └── tests/
│   │
│   └── api/                 # NestJS backend
│       └── src/
│           ├── core/        # Shared backend infrastructure
│           ├── config/      # Backend configuration
│           ├── database/    # Database integration
│           ├── modules/     # Application features
│           ├── integrations/# External service integrations
│           ├── app.module.ts
│           └── main.ts
│
├── packages/
│   └── contracts/           # Planned shared API schemas and types
│
├── docs/                    # Project documentation
├── .github/
│   └── workflows/           # GitHub Actions CI
├── .nvmrc
├── .prettierrc.json
├── .prettierignore
├── package.json
├── pnpm-workspace.yaml
└── pnpm-lock.yaml
```

## Getting Started

### Prerequisites

Install the following:

- Git
- Node.js 24
- pnpm 10.0.0

For Linux or WSL, we recommend managing Node.js through `nvm`.

### 1. Clone the Repository

```bash
git clone https://github.com/CSE115a-PocketWatch/PocketWatch.git
cd PocketWatch
```

### 2. Select the Node.js Version

```bash
nvm install
nvm use
```

The `.nvmrc` file specifies Node.js 24.

Enable Corepack if needed:

```bash
corepack enable
```

Verify the environment:

```bash
node --version
pnpm --version
```

### 3. Install Dependencies

From the repository root:

```bash
pnpm install
```

The monorepo uses pnpm workspaces to manage frontend, backend, and shared packages.

### 4. Start the Frontend

```bash
pnpm dev:web
```

Open:

http://localhost:3000

The frontend uses Next.js App Router.

Its main entry points are:

- `apps/web/src/app/layout.tsx` — Root application layout
- `apps/web/src/app/page.tsx` — Homepage
- `apps/web/src/app/global.css` — Global styles

### 5. Start the Backend

Open a second terminal in the repository root:

```bash
pnpm dev:api
```

The NestJS backend runs at:

http://localhost:3001

For the fastest local setup, copy the API example environment, fill in the Google OAuth values, start PostgreSQL, then run both apps:

```bash
cp apps/api/.env.example apps/api/.env
# Set Google OAuth values and TOKEN_ENCRYPTION_KEY in apps/api/.env
pnpm db:up
pnpm db:migrate
pnpm dev
```

The individual `pnpm dev:web` and `pnpm dev:api` commands remain available when you want separate terminals.

## Application Routes

| Page | Path |
| --- | --- |
| Calendar (home) | / and /calendar |
| Assignments | /assignments |
| Preferences | /profile/preferences |
| Sign in | /login |
| Legacy dashboard route (redirects to calendar) | /dashboard |

## Development Commands

Run commands from the repository root unless otherwise specified.

Root convenience commands include pnpm dev, pnpm db:up, pnpm db:down, and pnpm db:migrate.

| Command | Description |
| --- | --- |
| `pnpm dev:web` | Start the Next.js development server |
| `pnpm dev:api` | Start the NestJS development server |
| `pnpm build` | Build workspace packages with build scripts |
| `pnpm lint` | Run available workspace lint scripts |
| `pnpm typecheck` | Run available workspace TypeScript checks |
| `pnpm test` | Run available workspace test scripts |
| `pnpm format` | Format supported files with Prettier |
| `pnpm format:check` | Check formatting without modifying files |

### Frontend Validation

```bash
pnpm --filter @pocket-watch/web typecheck
pnpm --filter @pocket-watch/web lint
pnpm --filter @pocket-watch/web build
```

### Backend Validation

```bash
pnpm --filter @pocket-watch/api typecheck
pnpm --filter @pocket-watch/api build
```

### Formatting

Format the repository:

```bash
pnpm format
```

Check formatting:

```bash
pnpm format:check
```

Run formatting checks before opening a pull request.

## Development Guidelines

### Frontend

The frontend uses the Next.js App Router.

- Keep route definitions and layouts inside `src/app/`.
- Place reusable UI components inside `src/components/`.
- Organize feature-specific functionality inside `src/features/`.
- Keep API communication inside `src/services/`.
- Use `src/hooks/` for reusable React hooks.
- Use `src/constants/` for application constants.
- Avoid placing business logic directly inside page components when it can be separated into feature modules.

### Backend

The backend uses NestJS with a modular architecture.

- Keep application features inside `src/modules/`.
- Use `src/core/` for shared backend infrastructure.
- Keep environment configuration inside `src/config/`.
- Place database-related functionality inside `src/database/`.
- Keep third-party integrations inside `src/integrations/`.
- Use NestJS dependency injection for application services.
- Add tests for new business logic and API functionality.

### Shared Contracts

The planned `packages/contracts/` workspace will contain shared API request and response schemas.

Shared contracts should help the frontend and backend agree on data formats without duplicating type definitions.

## Git Workflow

PocketWatch follows a feature-branch and pull-request development workflow.

All changes to `main` should be submitted through pull requests rather than direct pushes.

The `main` branch is protected by GitHub branch protection rules, including a required backend CI status check.

### 1. Update Your Local Main Branch

Before starting new work, synchronize your local repository:

```bash
git switch main
git pull origin main
```

### 2. Create a Feature Branch

Create a new branch for your work:

```bash
git switch -c feat/feature-name
```

Use descriptive branch names following these conventions:

| Prefix | Purpose | Example |
| --- | --- | --- |
| `feat/` | New features | `feat/assignment-form` |
| `fix/` | Bug fixes | `fix/calendar-navigation` |
| `chore/` | Maintenance and configuration | `chore/update-eslint` |
| `docs/` | Documentation changes | `docs/update-readme` |
| `refactor/` | Code restructuring | `refactor/api-services` |
| `test/` | Tests and test improvements | `test/assignment-service` |

Do not implement new features directly on `main`.

### 3. Implement and Validate Changes

Before committing, run the relevant checks.

For frontend changes:

```bash
pnpm --filter @pocket-watch/web typecheck
pnpm --filter @pocket-watch/web lint
pnpm --filter @pocket-watch/web build
```

For backend changes:

```bash
pnpm --filter @pocket-watch/api typecheck
pnpm --filter @pocket-watch/api build
```

Check formatting:

```bash
pnpm format:check
```

Fix validation failures before requesting review.

### 4. Commit Your Changes

Stage the relevant files:

```bash
git add <files>
git status
```

Use descriptive commit messages.

Recommended format:

```text
<type>(<scope>): <description>
```

Examples:

```text
feat(web): add assignment creation form
feat(api): implement assignment endpoints
fix(web): correct calendar navigation
chore: update development dependencies
docs: update project setup instructions
```

Avoid committing generated build outputs, local environment files, or unrelated changes.

### 5. Push Your Feature Branch

Push your branch to GitHub:

```bash
git push -u origin feat/feature-name
```

Replace `feat/feature-name` with your actual branch name.

### 6. Open a Pull Request

1. Navigate to the PocketWatch GitHub repository.
2. Open the **Pull requests** tab.
3. Select **New pull request**.
4. Set the base branch to `main`.
5. Select your feature branch as the compare branch.
6. Add a descriptive title and summary.
7. Request a review from another engineer.
8. Wait for the required status checks and reviews before merging.

Pull requests should include:

- A summary of the changes
- Relevant implementation details
- Testing performed
- Screenshots for visible UI changes, when applicable
- Known limitations or follow-up work

Keep pull requests focused on a single feature, fix, or related set of changes whenever possible.

### 7. Pull Request Review and Merge Requirements

The `main` branch uses GitHub branch protection.

The following rules define the team's intended development workflow:

| Requirement | Policy |
| --- | --- |
| Pull requests | Required before merging into `main` |
| Code review | At least one approving review |
| Backend Checks | Required GitHub Actions status check |
| Frontend Checks | Planned as an additional required check |
| Review conversations | Resolve before merging |
| Up-to-date branches | Follow GitHub's configured requirement |
| Direct pushes to `main` | Avoid; enforce through branch protection |

Repository administrators must ensure the corresponding branch protection settings are enabled and saved in GitHub.

A pull request should not be merged until:

1. Required reviews have been completed.
2. All required CI checks have passed.
3. Review feedback has been addressed.
4. Required conversations have been resolved.
5. The branch satisfies any up-to-date requirements.

If a required check fails, fix the issue and push the correction to the same feature branch.

### 8. Update Your Branch When Necessary

If GitHub reports that your branch is behind `main`, update your local branch:

```bash
git fetch origin
git merge origin/main
```

Resolve any merge conflicts, run the relevant validation checks, and push the updated branch:

```bash
git push
```

### 9. Merge and Clean Up

Once the pull request satisfies the required checks and reviews, merge it using the repository's permitted merge method.

After merging:

```bash
git switch main
git pull origin main
```

Delete the completed local feature branch:

```bash
git branch -d feat/feature-name
```

Optionally delete the remote feature branch through GitHub.

## Continuous Integration

PocketWatch uses GitHub Actions to automatically validate code changes.

The CI workflow is located at:

```text
.github/workflows/ci.yml
```

### CI Triggers

The workflow is intended to run on:

- Pull requests targeting `main`
- Pushes to `main`

These checks help identify compilation errors and other problems before changes are merged.

### Required Status Checks

The `main` branch currently has the following required GitHub Actions check:

| Check | Purpose | Status |
| --- | --- | --- |
| Backend Checks | Validate the NestJS backend | Required |
| Frontend Checks | Validate the Next.js frontend | Planned |

Required status checks must pass before a pull request can be merged.

### Backend Checks

The `Backend Checks` job validates the NestJS backend.

Its validation includes:

- TypeScript type checking
- Backend compilation

Equivalent local commands:

```bash
pnpm --filter @pocket-watch/api typecheck
pnpm --filter @pocket-watch/api build
```

### Frontend Checks

Automated frontend validation is planned for GitHub Actions.

Until frontend CI is configured, frontend engineers must run the following commands locally before submitting a pull request:

```bash
pnpm --filter @pocket-watch/web typecheck
pnpm --filter @pocket-watch/web lint
pnpm --filter @pocket-watch/web build
```

Once the frontend workflow is implemented and verified, `Frontend Checks` should be added to the required status checks for `main`.

### Handling CI Failures

If a GitHub Actions check fails:

1. Open the pull request on GitHub.
2. Select the failed check.
3. Inspect the GitHub Actions logs.
4. Reproduce the failure locally.
5. Fix the underlying issue.
6. Commit and push the correction.
7. Wait for GitHub Actions to run again.

Do not merge pull requests with failing required checks.

### Branch Protection

Branch protection settings are managed in GitHub under:

**Settings → Branches → Branch protection rules**

The rule should target:

```text
main
```

Recommended protection settings:

- Require a pull request before merging.
- Require at least one approving review.
- Require status checks to pass before merging.
- Require `Backend Checks`.
- Require conversation resolution before merging.
- Require branches to be up to date before merging.
- Prevent bypassing branch protection rules where appropriate.

These settings help maintain code quality and prevent unreviewed changes from entering the main development branch.

### Continuous Deployment

Merging a pull request to `main` updates the live app.

Live site: https://pocket-watch-nine.vercel.app

| Part | Host | How it deploys |
| --- | --- | --- |
| Website (`apps/web`) | Vercel | Vercel deploys every push to `main` |
| API (`apps/api`) | Render | The `Deploy API` job in `.github/workflows/ci.yml` |
| Database | Neon (PostgreSQL) | The `Deploy API` job applies new migrations |

The `Deploy API` job runs only on pushes to `main`, after `Backend Checks` and `Frontend Checks` pass. It applies database migrations, then tells Render to deploy that commit. If the checks or migrations fail, the API isn't deployed.

Vercel doesn't wait for this job, so the website can be a few minutes ahead of the API. Migrations also run before the new API starts, so they must work with the API version that's already live.

#### Hosting Settings

**Render** (web service, root directory left blank):

- Build command: `pnpm install --frozen-lockfile --prod=false && pnpm --filter @pocket-watch/api build`
- Start command: `pnpm --filter @pocket-watch/api start`
- Health check path: `/health`
- Auto-Deploy: off

**Vercel:**

- Root directory: `apps/web`
- Production branch: `main`

#### Production Environment Variables

Set these in each service's settings. Never commit their values.

| Where | Variable | Value |
| --- | --- | --- |
| GitHub Actions secret | `PRODUCTION_DATABASE_URL` | Neon direct (not pooled) connection string |
| GitHub Actions secret | `RENDER_DEPLOY_HOOK_URL` | Deploy hook URL from the Render service settings |
| Render | `NODE_ENV` | `production` |
| Render | `DATABASE_URL` | Neon connection string |
| Render | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | From the Google Cloud project |
| Render | `GOOGLE_CALLBACK_URL` | `https://<website>/api/auth/google/callback` |
| Render | `FRONTEND_URL` | `https://<website>` |
| Render | `TOKEN_ENCRYPTION_KEY` | A new key, different from local development |
| Vercel | `API_BASE_URL` | `https://<api>`, with no slash at the end |
| Vercel | `DATABASE_URL` | Any placeholder PostgreSQL URL. Installing the workspace needs it, but the website never connects to it |

`API_BASE_URL` is read when the website is built, so redeploy the website after changing it.

The Google callback URL must use the website's domain, not the API's, so the session cookie is set on the website. Add the same URL to the OAuth client's authorized redirect URIs in Google Cloud.

#### Redeploying an Earlier Version

1. In Render, open the API service's deploy list and roll back to an earlier deploy.
2. In Vercel, open the project's deployments and roll back to the matching one.
3. Revert the broken pull request on GitHub, so the next merge doesn't deploy it again.

Rolling back doesn't undo database migrations. Fix those with a new migration. After a Vercel rollback, check that new merges go live again, since Vercel may need the next deployment promoted by hand.

## Environment Variables

Environment variables will be introduced as authentication, database, and Google Calendar integrations are implemented.

Do not commit:

- `.env`
- `.env.local`
- API keys
- OAuth client secrets
- Database credentials
- Access tokens or refresh tokens

Document required variables in example environment files without including real secrets.

## Application Workflow

1. A student signs in with Google.
2. The student creates, edits, and deletes assignments with deadlines and estimated completion times.
3. The student configures weekly availability and a daily study-time limit.
4. PocketWatch uses saved preferences and Google Calendar busy times to generate draft study sessions.
5. The student reviews the generated plan in Calendar.
6. Editing and exporting generated sessions to Google Calendar remain in progress.

Assignment and preference changes persist through the API. Editing, saving, and exporting generated study sessions to Google Calendar remain in progress.

## Documentation

Additional technical documentation is maintained in the `docs/` directory.

Keep documentation updated when making significant changes to:

- Architecture
- Dependencies
- Development commands
- API contracts
- Environment configuration
- Deployment procedures
- Team development conventions
- Git workflow and branch protection rules

## Project Goals

PocketWatch aims to provide a simple, practical study-planning experience that helps students translate assignments and deadlines into manageable calendar sessions.

The initial MVP prioritizes core scheduling functionality, maintainable code, and a reliable development workflow over advanced features.


## Docker Setup

PocketWatch supports local development using Docker Compose.

### Prerequisites

- Docker Desktop installed and running
- WSL2 integration enabled (Windows users)

Create apps/api/.env from apps/api/.env.example before starting and fill in the Google OAuth client ID, client secret, and encryption key.
### Running PocketWatch

From the repository root, run:

```bash
docker compose up --build
```

This builds and starts the frontend, backend, and PostgreSQL containers:

After startup, apply the database migrations once with: docker compose exec api pnpm db:migrate

- **Frontend (Next.js):** http://localhost:3000
- **Backend (NestJS):** http://localhost:3001
- **Database (PostgreSQL):** localhost:5433

Both services run in development mode with source code mounted into the containers.

### Stopping PocketWatch

Press `Ctrl + C` in the terminal running Docker Compose, or run:

```bash
docker compose down
```

### Viewing Container Status

```bash
docker compose ps
```

### Viewing Logs

```bash
docker compose logs -f
```

Docker manages the Node.js and pnpm dependencies inside the containers, so separate local installations are not required for this workflow.

