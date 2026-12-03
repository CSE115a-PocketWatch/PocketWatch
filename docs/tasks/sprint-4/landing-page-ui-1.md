---
id: landing-page-ui-1
story: "1.1 Sign in with Google"
sprint: 4
assignee: prithika-venkatesh
estimate_hours: 3
---

# landing-page-ui-1: Landing page with sign-in and app preview

## Problem
The home page only shows the app name and a sign-in or sign-out button. New users
can't tell what PocketWatch does before signing in.

## What to build
- Top bar with the PocketWatch logo and a Sign in link.
- Hero with a headline, a one-line description, a Continue with Google button, and
  a short privacy note.
- A preview of the weekly calendar next to the hero.
- A "How it works" section with three steps: add assignments, set study hours,
  get a study plan.
- Matches the app's colors (purple buttons, mint panels, lilac sessions).
- Stacks into one column on phone-width screens.

## Acceptance criteria
- Signed-out visitors see the landing page at /.
- Continue with Google starts the existing Google sign-in.
- Signed-in users still go to the calendar.
- Tests prefixed with landing-page-ui-1 cover the headline, the sign-in link, and
  the three steps.
