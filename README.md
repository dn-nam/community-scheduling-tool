# Đồng Hành Mentorship: scheduling

For [Quỹ học bổng Đồng Hành](https://donghanh.net) (Dong Hanh Scholarship Association).

Overseas Vietnamese mentors set their weekly free hours once, in their own time zone. Students in Vietnam see those hours in Vietnam time and book. Vietnamese and English, phone first.

**User manuals:** [open them all in Figma](https://www.figma.com/design/rwpH5xWVCjMibJoTU4QWSh/User-Mannual). No sign-in needed. Or go straight to one:

| | Tiếng Việt | English |
| --- | --- | --- |
| Mentor | [Hướng dẫn cho mentor](https://www.figma.com/design/rwpH5xWVCjMibJoTU4QWSh/User-Mannual?node-id=6-226) | [Guide for mentors](https://www.figma.com/design/rwpH5xWVCjMibJoTU4QWSh/User-Mannual?node-id=6-228) |
| Mentee | [Hướng dẫn cho mentee](https://www.figma.com/design/rwpH5xWVCjMibJoTU4QWSh/User-Mannual?node-id=6-230) | [Guide for mentees](https://www.figma.com/design/rwpH5xWVCjMibJoTU4QWSh/User-Mannual?node-id=6-232) |

**Setting it up?** Follow [docs/HUONG-DAN-CAI-DAT.md](docs/HUONG-DAN-CAI-DAT.md) (Tiếng Việt) or [docs/SETUP.md](docs/SETUP.md) (English). For the decisions behind it, see [docs/PLAN.md](docs/PLAN.md).

## For developers

Next.js on Vercel, Postgres and sign-in on Supabase, email through Resend.

```bash
npm install
cp .env.example .env.local   # fill in the Supabase values
npm run dev                  # http://localhost:3000
npm test                     # time zone and booking rules
npm run typecheck
```

| Where | What |
| --- | --- |
| `lib/config.ts` | Limits: sessions per student, hours of notice, days ahead |
| `public/logo.png`, `app/icon.svg` | Đồng Hành's logo, and the browser icon cut from it |
| `lib/i18n.ts` | Every word on the site and in the emails, in both languages |
| `lib/slots.ts` | Works out the open times (pure function, tested) |
| `app/actions.ts` | Everything that changes data |
| `app/api/daily/route.ts` | Daily reminders, called by `vercel.json` |
| `lib/meet.ts`, `lib/google.ts` | Google Meet links: calls to Google, and which link a session uses |
| `supabase/schema.sql` | The whole database |

**Updating a site that is already live?** Run `supabase/add-google-meet.sql` in Supabase before you deploy.

Three rules to keep:

1. **The browser never touches the tables.** They have Row Level Security on and no policies. Only server code reads them, through `db()`, so every page and action must first call `requireMe`, `requireApproved` or `requireAdmin`.
2. **Weekly hours are stored in the mentor's local time**, not UTC. That is what keeps "Tuesday 7 pm" at 7 pm when clocks change.
3. **`book_session` in the database has the final say** on double bookings and limits.

If you change `STUDENT_LIMIT`, also change the "2" in the `student_limit` message in `lib/i18n.ts`.

## License

[MIT](LICENSE) for the code. The Đồng Hành name and logo belong to Quỹ học bổng Đồng Hành.
