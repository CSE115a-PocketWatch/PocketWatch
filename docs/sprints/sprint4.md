# Sprint 4 Plan

- **Product:** PocketWatch
- **Team:** Arshia Gupta, Bhargavi Suresh, Jenita Jude, Prithika Venkatesh, Varia Kniazhevich, Vaishnavi Muchukota
- **Sprint dates:** 11/19/2026 - 12/07/2026
- **Sprint completion date:** 12/07/2026
- **Revision:**

## Goals

Finish the PocketWatch MVP end to end: students can save, edit, and delete assignments; set their study preferences; generate, preview, and adjust a study plan; get a warning when work doesn’t fit; and add finalized sessions to Google Calendar. Wrap up with end-to-end testing, bug fixes, and demo prep for the final presentation.

## Task Listing (priority order)

### User Story 2.2 (carry-over)

| Task | Assigned to |
| --- | --- |
| assignment-crud-1: POST /assignments + GET /assignments (own only, soonest deadline first) | Arshia Gupta |
| assignment-crud-2: Get one, edit, and delete an assignment | Jenita Jude |
| assignments-connect-1 (frontend): Load, add, and delete assignments on the dashboard through the API instead of browser memory | Prithika Venkatesh |
| assignment-edit-ui-1 (frontend): Edit an existing assignment from the Upcoming Tasks list | Vaishnavi Muchukota |

### User Story 3.1 (carry-over)

| Task | Assigned to |
| --- | --- |
| preferences-connect-1 (frontend): Load and save the Study Preferences page through GET/PUT /preferences | |

### User Story 3.2 (carry-over)

| Task | Assigned to |
| --- | --- |
| schedule-generate-1: POST /schedule/generate: busy times → free time → placed study sessions | Arshia Gupta |
| schedule-generate-2: Generate from saved assignments + saved preferences (defaults if none) | Bhargavi Vidhula Suresh |
| session-placement-2: Alternate study sessions between assignments each day; sooner-due assignment gets the extra session; handle same due dates | Jenita Jude |
| generate-plan-ui-1 (frontend): "Generate plan" button that shows the draft study sessions on the week grid | Vaishnavi Muchukota |

### User Story 3.3 (carry-over)

| Task | Assigned to |
| --- | --- |
| study-sessions-1: StudySession table + save the generated draft + list sessions | |
| study-sessions-2: Move, resize and delete a session + finalize the plan | |
| edit-sessions-ui-1 (frontend): Move, resize, or delete draft sessions on the week grid, and a Finalize button | |

### User Story 4.1

| Task | Assigned to |
| --- | --- |
| fit-overrides-1: When work doesn't fit, try in order: ignore daily limit → remove breaks → extend hours to 12am → otherwise return a "doesn't fit" warning | |
| fit-overrides-ui-1 (frontend): Doesn't-fit dialog with Override / Cancel, showing what was overridden or the "you're cooked" warning | |

### User Story 4.2

| Task | Assigned to |
| --- | --- |
| calendar-export-1: POST /calendar/export: creates Google Calendar events for finalized sessions, no duplicates | |
| export-button-ui-1 (frontend): "Add to Google Calendar" button that exports finalized sessions and shows what was added | |

### Other tasks

- End-to-end testing, bug fixes, and demo prep
- Final presentation
- Design: user profile wireframes, Study Preferences widget (Varia)

**Sprint total:** 90 hours

## Team Roles

| Team member | Role |
| --- | --- |
| Varia Kniazhevich | Product Owner, Designer |
| Bhargavi Suresh | Developer |
| Arshia Gupta | Developer |
| Jenita Jude | Developer |
| Prithika Venkatesh | Developer, Scrum Master |
| Vaishnavi Muchukota | Developer |
