import "server-only";
import { cache } from "react";
import { GOOGLE_APP, SITE_URL } from "./config";
import { createMeeting, freshAccess } from "./meet";
import type { Booking } from "./session";
import { db, must } from "./supabase";

export const GOOGLE_RETURN = `${SITE_URL}/admin/google`;

type Account = { email: string; refresh_token: string };

/** The organization's Google account, or null when nobody has connected one. */
export const googleAccount = cache(async () =>
  GOOGLE_APP
    ? ((await must(db().from("google_account").select("*").maybeSingle())) as Account | null)
    : null,
);

/** True when mentors may leave their link empty and get a Google Meet link for each session. */
export const autoLinks = async () => !!(await googleAccount());

/** Asks Google whether the connection still works. */
export async function googleWorks() {
  const account = await googleAccount();
  if (!GOOGLE_APP || !account) return false;
  try {
    await freshAccess(GOOGLE_APP, account.refresh_token);
    return true;
  } catch (e) {
    console.error("Google connection:", e);
    return false;
  }
}

/**
 * The link for one session: the one already made for it, else the mentor's own, else a new Google Meet.
 * Returns "" when Google fails. A booking never depends on Google: the next visit to the session tries again.
 */
export async function linkFor(b: Booking, own: string): Promise<string> {
  if (b.meeting_link) return b.meeting_link;
  if (own || b.status !== "confirmed" || Date.parse(b.ends_at) <= Date.now()) return own;
  try {
    const account = await googleAccount();
    if (!GOOGLE_APP || !account) return "";
    const link = await createMeeting(await freshAccess(GOOGLE_APP, account.refresh_token));
    // If both people opened the page at once, the first link saved wins, so they meet in the same place.
    const saved = await must(db().from("bookings").update({ meeting_link: link }).eq("id", b.id).eq("meeting_link", "").select("id"));
    if (saved?.length) return link;
    const row = (await must(db().from("bookings").select("meeting_link").eq("id", b.id).maybeSingle())) as Pick<Booking, "meeting_link"> | null;
    return row?.meeting_link ?? "";
  } catch (e) {
    console.error("Meeting link:", e);
    return "";
  }
}
