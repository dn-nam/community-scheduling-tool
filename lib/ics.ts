import { APP_NAME, SITE_URL } from "./config";

const stamp = (d: string | Date) => new Date(d).toISOString().replace(/[-:]|\.\d{3}/g, "");
const esc = (s: string) => s.replace(/\\/g, "\\\\").replace(/\r?\n/g, "\\n").replace(/([,;])/g, "\\$1");

/** Calendar lines may hold at most 75 bytes; Vietnamese letters take up to 3 each. */
function fold(line: string) {
  const out: string[] = [];
  let cur = "", size = 0;
  for (const ch of line) {
    const n = Buffer.byteLength(ch);
    if (size + n > 73) {
      out.push(cur);
      cur = " ";
      size = 1;
    }
    cur += ch;
    size += n;
  }
  return [...out, cur].join("\r\n");
}

export type Invite = {
  id: string;
  start: string;
  end: string;
  title: string;
  details: string;
  link: string;
  cancelled?: boolean;
  /** Set for emailed invites. Only this person is listed, so nobody sees another person's email. */
  attendee?: { name: string; email: string };
  organizer?: string;
};

export function makeIcs(i: Invite) {
  const quote = (s: string) => `"${s.replace(/["\r\n]/g, "")}"`;
  const mail = i.attendee && i.organizer;
  return [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Dong Hanh//Mentorship//VI", "CALSCALE:GREGORIAN",
    `METHOD:${mail ? (i.cancelled ? "CANCEL" : "REQUEST") : "PUBLISH"}`,
    "BEGIN:VEVENT",
    `UID:${i.id}@${new URL(SITE_URL).hostname}`,
    `SEQUENCE:${i.cancelled ? 1 : 0}`,
    `STATUS:${i.cancelled ? "CANCELLED" : "CONFIRMED"}`,
    `DTSTAMP:${stamp(new Date())}`, `DTSTART:${stamp(i.start)}`, `DTEND:${stamp(i.end)}`,
    `SUMMARY:${esc(i.title)}`, `DESCRIPTION:${esc(i.details)}`, `LOCATION:${esc(i.link)}`,
    ...(mail
      ? [
          `ORGANIZER;CN=${quote(APP_NAME)}:mailto:${i.organizer}`,
          `ATTENDEE;CN=${quote(i.attendee!.name)};PARTSTAT=ACCEPTED;RSVP=FALSE:mailto:${i.attendee!.email}`,
        ]
      : []),
    "END:VEVENT", "END:VCALENDAR", "",
  ].map(fold).join("\r\n");
}

export const googleCalendarUrl = (i: Invite) =>
  "https://calendar.google.com/calendar/render?" +
  new URLSearchParams({
    action: "TEMPLATE", text: i.title, dates: `${stamp(i.start)}/${stamp(i.end)}`,
    details: i.details, location: i.link,
  });
