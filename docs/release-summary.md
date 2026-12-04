# Release Summary

- **Product:** PocketWatch
- **Team members:** Arshia Gupta, Bhargavi Suresh, Jenita Jude, Prithika Venkatesh, Varia Kniazhevich, Vaishnavi Muchukota
- **Team:** Team PocketWatch
- **Date:** 12/03/2026

## Completed User Stories

- As an undergrad student, I want to create an account and log in safely, so that my study plans are saved across different devices and can be accessible from anywhere.
- As a student, I want to create, edit, and delete assignments with deadlines and time estimates, so that I can keep track of my upcoming tasks in the same place.
- As a student, I want to set my daily study limits, session lengths, and available hours, so that the app schedules sessions around my actual schedule.
- As a student, I want to generate preliminary study plans that break down large assignments into smaller parts, so that I don’t have to scramble right before the deadline.
  - Given I have an active assignment with a multi-hour time estimate and a future deadline, when I trigger “Generate Study Plan”, the system divides the total estimated time into smaller sessions distributed across available days prior to the due date.
  - Given multiple assignments exist with different due dates, when a plan is generated, then earlier deadlines are acknowledged and all sessions are scheduled to finish before each respective due date.
- As a graduate student, I want to preview and edit suggested study sessions before finalizing them, so that I have full control over my schedule.
- As an undergrad student, I want to receive an immediate warning if a task requires more time than I have available, so that I can adjust my availability early on.
  - If I create or edit an assignment whose estimated hours exceed the total available study hours remaining before its deadline (accounting for existing tasks and daily limits), when I try to generate a plan, the system immediately displays a prominent warning about this issue.
  - Given the warning is triggered, when I view the alert, then it specifies the exact hour deficit (e.g., "Requires 4 more hours than currently available before due date") so I know how much availability to free up or adjust.

## Known Problems

## Product Backlog

| Priority | ID | User story |
| --- | --- | --- |
| 1 | BL-FINSESH | As a student, I want to add finalized study sessions to my Google Calendar, so that I can visualize my workload along with other calendar events already there. |
| 2 | BL-RESCHED | As a student, I want missed study sessions to be rescheduled automatically, so that my plan stays on track when I fall behind. |
| 3 | BL-REMIND | As a student, I want a reminder shortly before a study session starts, so that I don’t forget to start working. |
| 4 | BL-PRIORITY | As a student, I want to mark an assignment as high priority, so that it gets scheduled before less urgent work. (Priority field exists (PR #15); scheduling by priority not yet built.) |
| 5 | BL-TRACK | As a young adult, I want to log how long I actually spent on each session, so that I can see whether my time estimates are realistic. |
| 6 | BL-BALANCE | As a young adult, I want a weekly summary of my study hours compared with my free time, so that I can maintain a healthy work-life balance. |
| 7 | BL-CANVAS | As a student, I want to import assignments from Canvas, so that I don’t have to enter each one manually. |
| 8 | BL-CALENDARS | As a student, I want to connect Outlook or Apple Calendar, so that I can use the app even if I don’t use Google Calendar. |
