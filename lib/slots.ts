import { DateTime } from "luxon";

/** Weekly free time in the mentor's local time. day: 1 = Monday … 7 = Sunday; start/end: minutes after midnight. */
export type Window = { day: number; start: number; end: number };
export type Span = { start: string; end: string };

export type SlotInput = {
  zone: string;
  windows: Window[];
  /** Local dates (YYYY-MM-DD) when the mentor is away, both ends included. */
  timeOff: { first_day: string; last_day: string }[];
  sessionMinutes: number;
  maxPerWeek: number;
  /** The mentor's confirmed sessions, from the start of this week on. */
  mentorBusy: Span[];
  /** The student's own confirmed sessions. */
  studentBusy?: Span[];
  noticeHours: number;
  horizonDays: number;
  now: Date;
};

/** The mentor's Monday-to-Sunday week that holds this moment. */
export function weekOf(iso: string, zone: string) {
  const start = DateTime.fromISO(iso, { zone }).startOf("week");
  return { start: start.toUTC().toISO()!, end: start.plus({ weeks: 1 }).toUTC().toISO()! };
}

/** Every start time a student can book, as UTC ISO strings in order. */
export function openSlots(o: SlotInput): string[] {
  const now = DateTime.fromJSDate(o.now, { zone: o.zone });
  const earliest = now.plus({ hours: o.noticeHours }).toMillis();
  const busy = [...o.mentorBusy, ...(o.studentBusy ?? [])].map((b) => [Date.parse(b.start), Date.parse(b.end)]);

  const perWeek = new Map<string, number>();
  for (const b of o.mentorBusy) {
    const key = weekOf(b.start, o.zone).start;
    perWeek.set(key, (perWeek.get(key) ?? 0) + 1);
  }

  const found = new Set<number>();
  for (let i = 0; i <= o.horizonDays; i++) {
    const day = now.startOf("day").plus({ days: i });
    const date = day.toISODate()!;
    if (o.timeOff.some((t) => date >= t.first_day && date <= t.last_day)) continue;

    for (const w of o.windows) {
      if (w.day !== day.weekday) continue;
      for (let m = w.start; m + o.sessionMinutes <= w.end; m += o.sessionMinutes) {
        const hour = Math.floor(m / 60);
        const start = day.set({ hour, minute: m % 60 });
        // When clocks jump forward, 02:30 may not exist that day.
        if (start.hour !== hour || start.minute !== m % 60) continue;
        const from = start.toMillis();
        const to = from + o.sessionMinutes * 60_000;
        if (from < earliest) continue;
        if (busy.some(([a, b]) => from < b && to > a)) continue;
        if ((perWeek.get(weekOf(start.toISO()!, o.zone).start) ?? 0) >= o.maxPerWeek) continue;
        found.add(from);
      }
    }
  }
  return [...found].sort((a, b) => a - b).map((t) => new Date(t).toISOString());
}

/** Checks weekly hours sent by a browser. Returns null when they make no sense. */
export function cleanWindows(raw: unknown): Window[] | null {
  if (!Array.isArray(raw) || raw.length > 40) return null;
  const out: Window[] = [];
  for (const r of raw) {
    const day = Number(r?.day), start = Number(r?.start), end = Number(r?.end);
    if (![day, start, end].every(Number.isInteger)) return null;
    if (day < 1 || day > 7 || start < 0 || end > 1440 || end <= start) return null;
    out.push({ day, start, end });
  }
  out.sort((a, b) => a.day - b.day || a.start - b.start);
  for (let i = 1; i < out.length; i++)
    if (out[i].day === out[i - 1].day && out[i].start < out[i - 1].end) return null;
  return out;
}
