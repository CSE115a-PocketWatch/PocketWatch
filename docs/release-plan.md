# Release Plan

- **Product:** PocketWatch
- **Team:** Arshia Gupta, Bhargavi Suresh, Jenita Jude, Prithika Venkatesh, Varia Kniazhevich, Vaishnavi Muchukota
- **Release:** PocketWatch v3.0 (MVP)
- **Release date:** End of Week 10
- **Revision:** 2.0, 11/20/2026

## High Level Goals (Jenita Jude)

- Users can add, view, edit, and delete assignments, including their deadlines and estimated completion time.
- Users can specify their available days and times, preferred study session length, and daily study limits.
- The app can divide assignments into manageable study sessions scheduled before their deadlines, accounting for availability and avoiding overlapping sessions.
- Users can preview their study plan and adjust sessions before adding them to their calendar.
- Students can connect their Google Calendar and add approved study sessions as calendar events.
- The app can notify students when there is insufficient available time to complete an assignment before its deadline.

## User Stories (Bhargavi Vidhula Suresh & Varia Kniazhevich)

### User Personas

- Undergraduate college student who is very busy with schoolwork, extracurriculars, and adjusting to adulthood. Tend to procrastinate until the last minute, when seeing the deadline on their calendar without warning beforehand – strategy that worked in high school, but not in college.
- Graduate college student who has a hard time maintaining their work-life balance between writing papers, meeting deadlines, work, and their personal family lives.

### User Stories

- As an undergrad student, I want to create an account and log in safely, so that my study plans are saved across different devices and can be accessible from anywhere.
- As a student, I want to create, edit, and delete assignments with deadlines and time estimates, so that I can keep track of my upcoming tasks in the same place.
- As a student, I want to set my daily study limits, session lengths, and available hours, so that the app schedules sessions around my actual schedule.
- As a student, I want to generate preliminary study plans that break down large assignments into smaller parts, so that I don’t have to scramble right before the deadline.
- As a graduate student, I want to preview and manually edit suggested study sessions before finalizing them, so that I have full control over my schedule.
- As a student, I want to add finalized study sessions to my Google Calendar, so that I can visualize my workload along with other calendar events already there.
- As an undergrad student, I want to receive an immediate warning if a task requires more time than I have available, so that I can adjust my availability early on.

## Complete List of User Stories

UPDATED 11/29/2026

| Sprint | Priority | User Story (x.y) | Story Points |
| --- | --- | --- | --- |
| Sprint 1 | Medium | Initial Presentation & documentation – product backlog, setting up Scrum board, Sprint & Release Plans | 7 |
| + Initial setup | High | Infrastructure: repo, CI, database, deployment | 5 |
| | | **SPRINT 1 TOTAL** | **12** |
| Sprint 2 | Medium | 2.1 As a student, I want to create an account and log in safely, so that my study plans are saved across different devices. | 5 |
| + Initial setup | High | Infrastructure: CI, PR templates, database, deployment | 3 |
| | | **SPRINT 2 TOTAL** | **8** |
| Sprint 3 | High | 3.1 As a student, I want to set my daily study limits, session lengths, and available hours, so that the app schedules sessions around my actual schedule. | 7 |
| | | **SPRINT 3 TOTAL** | **20** |
| Sprint 4 | | CARRY-OVER UNFINISHED WORK – User Stories 2.2, 3.1, 3.2, 3.3 – See Sprint 4 Plan | |
| | High | 2.2 As a student, I want to create, edit, and delete assignments with deadlines and time estimates, so that I can keep track of my upcoming tasks in the same place. | 5 |
| | High | 3.2 As a student, I want to generate preliminary study plans that break down large assignments into smaller parts, so that I don’t have to scramble right before the deadline. | 10 |
| | Medium | 3.3 As a student, I want to preview and manually edit suggested study sessions before finalizing them, so that I have full control over my schedule. | 5 |
| OPTIONAL | Low | 4.1 As a student, I want to receive an immediate warning if a task requires more time than I have available, so that I can adjust my availability early on. | 3 |
| OPTIONAL | High | 4.2 As a student, I want to add finalized study sessions to my Google Calendar, so that I can visualize my workload along with other calendar events already there. | 5 |
| Other Tasks | | End-to-end testing, bug fixes, demo prep. Final Presentations | 7 |
| | | **SPRINT 4 TOTAL** | **35** |
| **TOTAL** | | **ALL SPRINTS TOTAL** | **60** |

## Sanity check your release plan. (Arshia Gupta)

### Capacity

6 members working around 7.5 hours a week gives us 45 hours of work time per week. Given 15 points per sprint as our estimated average, 60 points across all four sprints is a reasonable amount of work with our team’s capacity. The work distribution across the sprints is reasonable and the work will be evenly divided among the team. Based on the fact that midterms, finals, and other academic stressors build up as the quarter goes on, the majority of points are distributed to Sprint 1 and Sprint 2 rather than the last two sprints.

## Product Backlog (Prithika Venkatesh)

These high-level goals and user stories came up during release planning but are not in the v2.0 release. We will revisit this backlog after each sprint. The PO may promote items into the release or move release stories down to the backlog as priorities change. Whatever remains at the end of Sprint 4 will be the starting point for the next release.

### High-level goals (not in this release)

- Users can track the time they actually spend studying and see how it compares to their estimates and free time.
- The app adapts the study plan automatically when things change, such as missed sections or new calendar events.
- Users can bring in assignments and calendars from other tools other than manual entry and Google Calendar.

### User stories (in priority order)

| Priority | ID | User story | Est. points |
| --- | --- | --- | --- |
| 1 | BL-FINSESH | As a student, I want to add finalized study sessions to my Google Calendar, so that I can visualize my workload along with other calendar events already there. | |
| 2 | BL-RESCHED | As a student, I want missed study sessions to be rescheduled automatically, so that my plan stays on track when I fall behind. | |
| 3 | BL-REMIND | As a student, I want a reminder shortly before a study session starts, so that I don’t forget to start working. | |
| 4 | BL-PRIORITY | As a student, I want to mark an assignment as high priority, so that it gets scheduled before less urgent work. (Priority field exists (PR #15); scheduling by priority not yet built.) | |
| 5 | BL-TRACK | As a young adult, I want to log how long I actually spent on each session, so that I can see whether my time estimates are realistic. | |
| 6 | BL-BALANCE | As a young adult, I want a weekly summary of my study hours compared with my free time, so that I can maintain a healthy work-life balance. | |
| 7 | BL-CANVAS | As a student, I want to import assignments from Canvas, so that I don’t have to enter each one manually. | |
| 8 | BL-CALENDARS | As a student, I want to connect Outlook or Apple Calendar, so that I can use the app even if I don’t use Google Calendar. | |
