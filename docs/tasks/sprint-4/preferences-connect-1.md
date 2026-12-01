---
id: preferences-connect-1
story: 3.1
sprint: 4
assignee: prithika-venkatesh
estimate_hours: 3
---

# Load and save Study Preferences through the API

## Description

Serves story 3.1 by connecting the Study Preferences page to the
preferences API, so a student's daily limit, session length, and
available hours are saved and loaded again next time.

## Specs

- Add a preferences API client in
  apps/web/src/features/student-preferences/preferences-api.ts with
  loadPreferences (GET /api/preferences) and savePreferences
  (PUT /api/preferences).
- Send the session cookie with every request (credentials: 'include').
- Check the API response has the expected fields before using it, and
  keep only the fields the form needs.
- Add a ConnectedPreferencesForm component that loads preferences when
  the page opens, shows a loading state, and shows an error if loading
  fails.
- If the student has no saved preferences, use the default preferences.
- Saving sends the form values with PUT and shows "Preferences saved."
- A 401 response sends the user to /login.
- The /profile/preferences page uses ConnectedPreferencesForm.
- Add tests in
  apps/web/src/features/student-preferences/PreferencesConnect.test.tsx
  with fetch mocked.
- Prefix every test name with "preferences-connect-1 ".

## Out of scope

- Changes to the preferences backend or validation rules.
- Changes to the PreferencesForm fields or layout.

## Requirements

- Tests use no real services: fetch is mocked.
- Existing web tests, typecheck, and build must continue to pass.

## Acceptance criteria

1. Saved preferences are loaded into the form when the page opens.
2. Default preferences are used when none are saved.
3. A loading message shows while preferences load.
4. An error message shows if loading fails.
5. Saving sends PUT /api/preferences with the form values and shows "Preferences saved."
6. A failed save shows an error message.
7. A 401 response while loading or saving sends the user to /login.
