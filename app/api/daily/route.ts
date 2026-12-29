import { timingSafeEqual } from "node:crypto";
import { mailGoogleBroken, mailSession, mailWaiting } from "@/lib/email";
import { people } from "@/lib/data";
import { autoLinks, googleWorks, linkFor } from "@/lib/google";
import type { Booking, Mentor } from "@/lib/session";
import { db, must } from "@/lib/supabase";

export const maxDuration = 60;

/**
 * Vercel calls this once a day (see vercel.json). It sends reminders, tells the coordinator
 * who is waiting, and gives the free Supabase project some regular activity.
 */
export async function GET(request: Request) {
  const want = Buffer.from(`Bearer ${process.env.CRON_SECRET}`);
  const got = Buffer.from(request.headers.get("authorization") ?? "");
  if (!process.env.CRON_SECRET || want.length !== got.length || !timingSafeEqual(want, got))
    return new Response("Not allowed", { status: 401 });

  // The free plan may run this up to an hour late, so look 26 hours ahead.
  const now = Date.now();
  const due = (await must(
    db().from("bookings").select("*").eq("status", "confirmed").is("reminded_at", null)
      .gt("starts_at", new Date(now).toISOString())
      .lt("starts_at", new Date(now + 26 * 3_600_000).toISOString()).order("starts_at"),
  )) as Booking[];
  const who = await people(due.flatMap((b) => [b.mentor_id, b.student_id]));
  const links = new Map<string, string>();
  if (due.length) {
    const rows = (await must(db().from("mentors").select("*").in("id", [...new Set(due.map((b) => b.mentor_id))]))) as Mentor[];
    rows.forEach((m) => links.set(m.id, m.meeting_link));
  }

  // Using the connection every day also stops Google from expiring it after six quiet months.
  const google = (await autoLinks()) ? await googleWorks() : null;
  if (google === false) await mailGoogleBroken();

  let sent = 0;
  for (const b of due) {
    const own = links.get(b.mentor_id) ?? "";
    const link = google ? await linkFor(b, own) : b.meeting_link || own;
    if (await mailSession("reminder", b, who.get(b.mentor_id)!, who.get(b.student_id)!, link)) {
      await must(db().from("bookings").update({ reminded_at: new Date().toISOString() }).eq("id", b.id));
      sent++;
    }
  }

  const waiting = (await must(db().from("profiles").select("id").eq("status", "pending"))) as { id: string }[];
  if (waiting.length) await mailWaiting(waiting.length);
  return Response.json({ reminders: sent, due: due.length, waiting: waiting.length, google });
}
