# Đồng Hành Mentorship: plan and decisions

**Goal:** a mentor sets their hours once, and a student books in under a minute without working out a time zone.

## Who does what

- **Mentor:** signs in, confirms time zone, ticks weekly hours. Can paste their own meeting link. Can add days away.
- **Student:** signs in, picks a mentor, sees open times in their own time zone, writes one line, books.
- **Coordinator:** approves people, sees all sessions, cancels, pauses accounts, downloads data.

## Decisions

| Decision | Why |
| --- | --- |
| Emailed 6-digit code, Google sign-in optional | No passwords to forget or reset |
| Bookings confirm instantly | Removes the back-and-forth that causes the bottleneck |
| Everyone must be approved, individually or by a pasted email list | Some students are minors |
| Mentors and students never see each other's email | Same reason; the coordinator can see every session |
| At most 2 upcoming sessions per student, 24 hours' notice, 28 days ahead | Shares mentors fairly and respects their time |
| Mentors choose session length and a weekly maximum | Protects volunteers from overload |
| One organization Google account creates a Google Meet link per session | Mentors have nothing to connect, and unlike a Calendar invite it shows nobody's email |
| Those meetings are open to anyone with the link | The organization's account is not there to let people in |
| A failed link never blocks a booking | The session page and the daily job try again |
| One reminder, the morning before or of the session (Vietnam time) | The free Vercel plan runs scheduled jobs once a day |

## To confirm with the organization

- Are instant booking and approved-only students right for them?
- Which domain will they use? Email needs one.
- Has Vercel confirmed that the free plan covers them? It is meant for personal, non-commercial use.
- Do they need a parent's consent for students under 18, and how long will they keep student data?

## Not in version 1

Google Calendar sync, chat, ratings, automatic matching, group sessions.
