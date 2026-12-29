import "server-only";
import { SITE_URL } from "./config";
import { people } from "./data";
import { linkFor } from "./google";
import { dict } from "./i18n";
import type { Invite } from "./ics";
import { requireApproved, type Booking } from "./session";
import { db, must } from "./supabase";

/** A session, only if the signed-in person takes part in it or is a coordinator. */
export async function loadSession(id: string) {
  const me = await requireApproved();
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const booking = (await must(db().from("bookings").select("*").eq("id", id).maybeSingle())) as Booking | null;
  if (!booking || (![booking.mentor_id, booking.student_id].includes(me.id) && !me.is_admin)) return null;
  const who = await people([booking.mentor_id, booking.student_id]);
  const mentor = who.get(booking.mentor_id)!, student = who.get(booking.student_id)!;
  const row = (await must(db().from("mentors").select("meeting_link").eq("id", mentor.id).maybeSingle())) as { meeting_link: string } | null;
  const link = await linkFor(booking, row?.meeting_link ?? "");
  const other = me.id === mentor.id ? student : mentor;
  const t = dict[me.locale].mail;
  const invite: Invite = {
    id: booking.id, start: booking.starts_at, end: booking.ends_at, link,
    title: t.event(other.full_name), details: `${t.topic}: ${booking.topic}\n${SITE_URL}/sessions/${id}`,
  };
  return { me, booking, mentor, student, other, link, invite };
}
