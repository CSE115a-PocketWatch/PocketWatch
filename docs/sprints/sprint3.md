# Sprint 3 Plan

- **Product:** PocketWatch
- **Team:** Arshia Gupta, Bhargavi Suresh, Jenita Jude, Prithika Venkatesh, Varia Kniazhevich, Vaishnavi Muchukota
- **Sprint dates:** 11/04/2026 - 11/18/2026
- **Sprint completion date:** 11/18/2026
- **Revision:**

## Goals

Build the foundation of our product: students can enter assignments and availability and get a generated study/work schedule based on how long their task takes to complete. Verify that Google Calendar integration is feasible.

## Task Listing (priority order)

### User Story 2.2

As a student, I want to create, edit, and delete assignments with deadlines and time estimates, so that I can keep track of my upcoming tasks in the same place.

| Task | Assigned to |
| --- | --- |
| Define assignment schemas | Vaishnavi Muchukota, Prithika Venkatesh |
| Add Assignment table to database | Vaishnavi Muchukota, Prithika Venkatesh |
| Build backend for creating and viewing assignments | Arshia Gupta |
| Build backend for editing and deleting assignments | |
| Google “get” function for existing calendar events | Arshia Gupta |
| How to account for different time zones? | |
| Building Students Preference settings backend | Bhargavi Vidhula Suresh |
| Building student preference settings frontend | Bhargavi Vidhula Suresh |
| Build assignment calendar view | Prithika Venkatesh |
| Add delete with confirmation (DEPENDS on Build assignment calendar view) | Vaishnavi Muchukota, Prithika Venkatesh |
| Build add/edit assignment form (DEPENDS on Build backend for creating and viewing assignments) | Vaishnavi Muchukota, Prithika Venkatesh |
| Write API tests, including that users can't access other users assignments | |

### User Story 3.1

As a student, I want to set my daily study limits, session lengths, and available hours, so that the app schedules sessions around my actual schedule.

| Task | Assigned to |
| --- | --- |
| Implement real-time checking (so we don’t create events in the past, relative to user, should calculate upon “click”) | Bhargavi Vidhula Suresh |
| Bhargavi Vidhula Suresh to explain this more | |

### User Story 3.2

As a student, I want to generate preliminary study plans that break down large assignments into smaller parts, so that I don’t have to scramble right before the deadline.

| Task | Assigned to |
| --- | --- |
| Build logic for inserting assignment in existing schedule | Bhargavi Vidhula Suresh, Jenita Jude |
| Figure out how to find what time/day it is | Arshia Gupta |
| Show at most 3 options for different schedules | |
| Student is able to choose setting initially for when they’re willing to work (days/times) | |
| Where would this be inputted | Varia Kniazhevich |

**Sprint total:** 90 hours

## Team Roles

| Team member | Role |
| --- | --- |
| Varia Kniazhevich | Product Owner, Designer |
| Bhargavi Suresh | Developer |
| Arshia Gupta | Developer, Scrum Master |
| Jenita Jude | Developer |
| Prithika Venkatesh | Developer |
| Vaishnavi Muchukota | Developer |
