---
id: deploy-pipeline-1
story: 1.1
sprint: 4
assignee: arshyg
estimate_hours: 6
---

# Deploy PocketWatch automatically when main is updated

## Description

Puts PocketWatch online and updates it automatically when a pull request is merged to main, so students can use it without running it locally.

Includes hosting the website on Vercel, the API on Render, and the database on Neon, a GitHub Actions deploy job, a health check route, and README instructions. A custom domain, a staging environment, automatic rollback, monitoring, and Google app verification are out of scope.

## Specs

- Add a deploy job to .github/workflows/ci.yml that runs only on pushes to main, after Backend Checks and Frontend Checks pass.
- The deploy job applies database migrations with prisma migrate deploy, then starts the API deploy through a Render deploy hook. If the migrations fail, the API isn't deployed.
- Only one deploy job runs at a time.
- Turn off Render's own automatic deploys, so the API only deploys through the deploy job.
- Vercel deploys the website from main through its GitHub integration, with API_BASE_URL set to the Render API's address.
- Add GET /health to the API. It returns 200 with { "status": "ok" } without signing in, and Render uses it as the health check.
- The production Google callback URL goes through the website (/api/auth/google/callback), so the session cookie is set on the website's domain.
- Update the README's Continuous Deployment section with the live URL, how a deploy works, the names of the required environment variables, and how to redeploy an earlier version.
- Add tests in apps/api/src/health/health.controller.test.ts, prefixing every test name with "deploy-pipeline-1 ".

## Requirements

- Keep secrets in GitHub Actions, Render, and Vercel settings; never commit them or print them in logs.
- Use a different TOKEN_ENCRYPTION_KEY and database in production than in local development.
- Set NODE_ENV=production for the running API, so session cookies are only sent over HTTPS.
- Don't change the database schema or add dependencies.
- Local development and Docker Compose must keep working.
- Existing tests, typecheck, and builds must continue to pass.

## Acceptance criteria

1. Merging a pull request to main updates the live website and API without manual steps.
2. If Backend Checks or Frontend Checks fail on main, migrations don't run and the API isn't deployed.
3. GET /health returns 200 with { "status": "ok" } without signing in.
4. On the live site, a Google test user can sign in, stay signed in after a refresh, and save an assignment that's still there after a refresh.
5. The README explains how deployment works and lists the required environment variables without their values.
