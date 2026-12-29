import "server-only";
import { HORIZON_DAYS, NOTICE_HOURS } from "./config";
import { autoLinks } from "./google";
import { db, must } from "./supabase";
import { openSlots } from "./slots";
import type { Booking, Mentor, Profile } from "./session";

const span = (b: { starts_at: string; ends_at: string }) => ({ start: b.starts_at, end: b.ends_at });

/** Approved mentors whose sessions will have a meeting link, each with the times this student can book. */
export async function mentorsWithSlots(studentId: string, onlyMentor?: string) {
  let q = db().from("profiles").select("*").eq("role", "mentor").eq("status", "approved");
  if (onlyMentor) q = q.eq("id", onlyMentor);
  const profiles = (await must(q)) as Profile[];
  if (!profiles.length) return [];

  const now = new Date();
  const weekAgo = new Date(now.getTime() - 8 * 86_400_000).toISOString();
  let details = db().from("mentors").select("*");
  let booked = db().from("bookings").select("mentor_id,starts_at,ends_at").eq("status", "confirmed").gte("starts_at", weekAgo);
  let away = db().from("time_off").select("*").gte("last_day", weekAgo.slice(0, 10));
  if (onlyMentor) {
    details = details.eq("id", onlyMentor);
    booked = booked.eq("mentor_id", onlyMentor);
    away = away.eq("mentor_id", onlyMentor);
  }
  const [mentors, bookings, timeOff, own, auto] = await Promise.all([
    must(details) as Promise<Mentor[]>,
    must(booked) as Promise<Booking[]>,
    must(away) as Promise<{ mentor_id: string; first_day: string; last_day: string }[]>,
    must(db().from("bookings").select("starts_at,ends_at").eq("student_id", studentId).eq("status", "confirmed").gte("ends_at", now.toISOString())) as Promise<Booking[]>,
    autoLinks(),
  ]);

  return profiles.flatMap((profile) => {
    const mentor = mentors.find((m) => m.id === profile.id);
    if (!mentor || !(mentor.meeting_link || auto)) return [];
    const slots = openSlots({
      zone: profile.time_zone,
      windows: mentor.weekly_hours,
      timeOff: timeOff.filter((x) => x.mentor_id === mentor.id),
      sessionMinutes: mentor.session_minutes,
      maxPerWeek: mentor.max_per_week,
      mentorBusy: bookings.filter((b) => b.mentor_id === mentor.id).map(span),
      studentBusy: own.map(span),
      noticeHours: NOTICE_HOURS,
      horizonDays: HORIZON_DAYS,
      now,
    });
    return [{ profile, mentor, slots }];
  });
}

export const mentorWithSlots = async (mentorId: string, studentId: string) =>
  (await mentorsWithSlots(studentId, mentorId))[0] ?? null;

export async function people(ids: string[]) {
  if (!ids.length) return new Map<string, Profile>();
  const rows = (await must(db().from("profiles").select("*").in("id", [...new Set(ids)]))) as Profile[];
  return new Map(rows.map((r) => [r.id, r]));
}

export async function upcomingFor(me: Profile) {
  const rows = (await must(
    db().from("bookings").select("*")
      .eq(me.role === "mentor" ? "mentor_id" : "student_id", me.id)
      .eq("status", "confirmed").gte("ends_at", new Date().toISOString()).order("starts_at"),
  )) as Booking[];
  return { rows, who: await people(rows.flatMap((b) => [b.mentor_id, b.student_id])) };
}

/** Reads a whole table; Supabase returns at most 1,000 rows per request. */
export async function everything(table: string, order: string) {
  const out: Record<string, unknown>[] = [];
  for (let from = 0; ; from += 1000) {
    const rows = (await must(db().from(table).select("*").order(order).range(from, from + 999))) as Record<string, unknown>[];
    out.push(...rows);
    if (rows.length < 1000) return out;
  }
}
