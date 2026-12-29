"use server";

import { randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { ADMIN_EMAILS, GOOGLE_APP, GOOGLE_LOGIN, SITE_URL, STUDENT_LIMIT } from "@/lib/config";
import { mentorWithSlots, people } from "@/lib/data";
import { mailApproved, mailSession } from "@/lib/email";
import { GOOGLE_RETURN, googleAccount, linkFor } from "@/lib/google";
import { consentUrl, revoke } from "@/lib/meet";
import { getMe, getUser, requireAdmin, requireApproved, requireMe, type Booking, type Profile } from "@/lib/session";
import { cleanWindows, weekOf } from "@/lib/slots";
import { authClient, db, must } from "@/lib/supabase";
import { validZone } from "@/lib/time";

const text = (f: FormData, k: string, max: number) => String(f.get(k) ?? "").trim().slice(0, max);
const isEmail = (s: string) => /^[^\s@,;<>"]+@[^\s@,;<>"]+\.[^\s@,;<>"]+$/.test(s) && s.length < 255;
const isId = (s: string) => /^[0-9a-f-]{36}$/i.test(s);
const YEAR = 60 * 60 * 24 * 365;

// ---------- Sign-in ----------

export async function sendCode(f: FormData) {
  const email = text(f, "email", 254).toLowerCase();
  if (!isEmail(email)) redirect("/?err=badEmail");
  const { error } = await (await authClient()).auth.signInWithOtp({ email });
  if (error) {
    console.error("Sign-in code:", error.message);
    redirect("/?err=mailLimit");
  }
  (await cookies()).set("pending_email", email, { httpOnly: true, sameSite: "lax", maxAge: 3600, path: "/" });
  redirect("/");
}

export async function checkCode(f: FormData) {
  const jar = await cookies();
  const email = jar.get("pending_email")?.value;
  if (!email) redirect("/");
  const token = text(f, "code", 20).replace(/\D/g, "");
  const { error } = await (await authClient()).auth.verifyOtp({ email, token, type: "email" });
  if (error) redirect("/?err=badCode");
  jar.delete("pending_email");
  redirect("/home");
}

export async function otherEmail() {
  (await cookies()).delete("pending_email");
  redirect("/");
}

export async function googleSignIn() {
  if (!GOOGLE_LOGIN) redirect("/");
  const { data, error } = await (await authClient()).auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: `${SITE_URL}/auth/callback` },
  });
  if (error || !data.url) redirect("/?err=login");
  redirect(data.url);
}

export async function signOut() {
  await (await authClient()).auth.signOut({ scope: "local" });
  redirect("/");
}

export async function setLanguage(f: FormData) {
  const locale = f.get("lang") === "en" ? "en" : "vi";
  (await cookies()).set("lang", locale, { sameSite: "lax", maxAge: YEAR, path: "/" });
  const me = await getMe();
  if (me) await must(db().from("profiles").update({ locale }).eq("id", me.id));
  revalidatePath("/", "layout");
}

// ---------- Your own account ----------

export async function createProfile(f: FormData) {
  const user = await getUser();
  if (!user) redirect("/");
  if (await getMe()) redirect("/home");

  const full_name = text(f, "name", 80), time_zone = text(f, "zone", 60);
  const admin = ADMIN_EMAILS.includes(user.email);
  const invite = (await must(db().from("preapproved").select("*").eq("email", user.email).maybeSingle())) as { role: "student" | "mentor" } | null;
  // Someone approved in advance gets the role the coordinator chose, whatever they tick.
  const role = admin ? "coordinator" : invite?.role ?? text(f, "role", 10);
  if (!full_name || !validZone(time_zone) || !["student", "mentor", "coordinator"].includes(role) || (role === "coordinator" && !admin))
    redirect("/welcome?err=form");

  const locale = (await cookies()).get("lang")?.value === "en" ? "en" : "vi";
  await must(db().from("profiles").insert({
    id: user.id, email: user.email, full_name, role, time_zone, locale, about: text(f, "about", 500),
    is_admin: admin, status: admin || invite ? "approved" : "pending",
  }));
  if (invite) await must(db().from("preapproved").delete().eq("email", user.email));
  if (role === "mentor") {
    await must(db().from("mentors").insert({ id: user.id, headline: text(f, "about", 120) }));
    redirect("/hours");
  }
  redirect("/home");
}

export async function saveAccount(f: FormData) {
  const me = await requireMe();
  const full_name = text(f, "name", 80), time_zone = text(f, "zone", 60);
  if (!full_name || !validZone(time_zone)) redirect("/account?err=form");
  await must(db().from("profiles").update({ full_name, time_zone }).eq("id", me.id));
  redirect("/account?ok=saved");
}

// ---------- Mentor ----------

async function requireMentor() {
  const me = await requireMe();
  if (me.role !== "mentor" || me.status === "blocked") redirect("/home");
  return me;
}

export async function saveHours(_: string | null, f: FormData): Promise<string | null> {
  const me = await requireMentor();
  let raw: unknown = null;
  try {
    raw = JSON.parse(text(f, "hours", 5000));
  } catch {}
  const weekly_hours = cleanWindows(raw);
  const time_zone = text(f, "zone", 60), meeting_link = text(f, "link", 500);
  const session_minutes = Number(f.get("length")), max_per_week = Number(f.get("perWeek"));
  if (meeting_link && !(/^https:\/\//i.test(meeting_link) && URL.canParse(meeting_link))) return "link";
  if (!weekly_hours || !validZone(time_zone) || ![30, 45, 60].includes(session_minutes) || ![1, 2, 3, 5, 10].includes(max_per_week))
    return "form";

  await must(db().from("mentors").upsert({
    id: me.id, weekly_hours, session_minutes, max_per_week,
    meeting_link: meeting_link.replace(/^https/i, "https"),
    headline: text(f, "headline", 120), bio: text(f, "bio", 1000),
  }));
  await must(db().from("profiles").update({ time_zone }).eq("id", me.id));
  redirect("/home?ok=saved");
}

export async function addTimeOff(f: FormData) {
  const me = await requireMentor();
  const first_day = text(f, "first", 10), last_day = text(f, "last", 10) || first_day;
  const ok = (d: string) => /^\d{4}-\d\d-\d\d$/.test(d) && !Number.isNaN(Date.parse(d));
  if (!ok(first_day) || !ok(last_day) || last_day < first_day) redirect("/hours?err=form");
  await must(db().from("time_off").insert({ mentor_id: me.id, first_day, last_day }));
  redirect("/hours?ok=saved");
}

export async function removeTimeOff(f: FormData) {
  const me = await requireMentor();
  const id = text(f, "id", 36);
  if (isId(id)) await must(db().from("time_off").delete().eq("id", id).eq("mentor_id", me.id));
  redirect("/hours?ok=saved");
}

// ---------- Sessions ----------

export async function bookSlot(f: FormData) {
  const me = await requireApproved();
  const mentorId = text(f, "mentor", 36), start = text(f, "start", 40), topic = text(f, "topic", 500);
  if (me.role !== "student" || !isId(mentorId)) redirect("/home");
  if (!topic || !start) redirect(`/mentors/${mentorId}?err=form`);

  // Work the open times out again here: never trust a time sent by the browser.
  const found = await mentorWithSlots(mentorId, me.id);
  if (!found?.slots.includes(start)) redirect(`/mentors/${mentorId}?err=not_available`);
  const { profile, mentor } = found;
  const end = new Date(Date.parse(start) + mentor.session_minutes * 60_000).toISOString();
  const week = weekOf(start, profile.time_zone);

  const { data: id, error } = await db().rpc("book_session", {
    p_mentor: mentorId, p_student: me.id, p_start: start, p_end: end, p_topic: topic,
    p_week_start: week.start, p_week_end: week.end, p_student_limit: STUDENT_LIMIT,
  });
  if (error) {
    const known = ["not_available", "student_limit"].find((k) => error.message.includes(k));
    if (!known) throw new Error(error.message);
    redirect(`/mentors/${mentorId}?err=${known}`);
  }
  const booking = (await must(db().from("bookings").select("*").eq("id", id).single())) as Booking;
  const link = await linkFor(booking, mentor.meeting_link);
  after(() => mailSession("booked", booking, profile, me, link));
  redirect(`/sessions/${id}?ok=booked`);
}

/** Cancels only sessions that are still to come, and tells both people. */
async function cancelBookings(ids: string[], by: Booking["cancelled_by"], reason: string) {
  if (!ids.length) return;
  const rows = (await must(
    db().from("bookings").update({ status: "cancelled", cancelled_by: by, cancel_reason: reason })
      .in("id", ids).eq("status", "confirmed").gt("starts_at", new Date().toISOString()).select("*"),
  )) as Booking[];
  const who = await people(rows.flatMap((b) => [b.mentor_id, b.student_id]));
  after(async () => {
    for (const b of rows) await mailSession("cancelled", b, who.get(b.mentor_id)!, who.get(b.student_id)!, "");
  });
}

export async function cancelSession(f: FormData) {
  const me = await requireApproved();
  const id = text(f, "id", 36);
  if (!isId(id)) redirect("/home");
  const b = (await must(db().from("bookings").select("*").eq("id", id).maybeSingle())) as Booking | null;
  const by = !b ? null : b.mentor_id === me.id ? "mentor" : b.student_id === me.id ? "student" : me.is_admin ? "coordinator" : null;
  if (!by) redirect("/home");
  await cancelBookings([id], by, text(f, "reason", 300));
  redirect(`/sessions/${id}`);
}

// ---------- Coordinator ----------

export async function setPerson(f: FormData) {
  const admin = await requireAdmin();
  const id = text(f, "id", 36), what = text(f, "do", 20);
  if (!isId(id) || id === admin.id) redirect("/admin");
  const p = (await must(db().from("profiles").select("*").eq("id", id).maybeSingle())) as Profile | null;
  if (!p) redirect("/admin");
  const update = (v: Partial<Profile>) => must(db().from("profiles").update(v).eq("id", id));

  if (what === "approve") {
    await update({ status: "approved" });
    if (p.status === "pending") after(() => mailApproved(p));
  } else if (what === "block") {
    await update({ status: "blocked", is_admin: false });
    const rows = (await must(
      db().from("bookings").select("id").eq(p.role === "mentor" ? "mentor_id" : "student_id", id)
        .eq("status", "confirmed").gt("starts_at", new Date().toISOString()),
    )) as { id: string }[];
    await cancelBookings(rows.map((r) => r.id), "coordinator", "");
  } else if (what === "delete" && p.status === "blocked") {
    const { error } = await db().auth.admin.deleteUser(id);
    if (error) throw new Error(error.message);
  } else if ((what === "admin" || what === "unadmin") && p.status === "approved") {
    await update({ is_admin: what === "admin" });
  }
  redirect("/admin?ok=saved");
}

export async function preapprove(f: FormData) {
  await requireAdmin();
  const role = f.get("role") === "mentor" ? "mentor" : "student";
  const emails = [...new Set(text(f, "emails", 50_000).toLowerCase().split(/[\s,;<>"]+/).filter(isEmail))].slice(0, 1000);
  if (!emails.length) redirect("/admin?err=badEmail");

  // People already waiting are approved now; the rest are remembered for when they sign in.
  const known: Profile[] = [];
  for (let i = 0; i < emails.length; i += 100)
    known.push(...((await must(db().from("profiles").select("*").in("email", emails.slice(i, i + 100)))) as Profile[]));
  const waiting = known.filter((p) => p.status === "pending" && p.role === role);
  for (const p of waiting) await must(db().from("profiles").update({ status: "approved" }).eq("id", p.id));
  after(async () => {
    for (const p of waiting) await mailApproved(p);
  });
  const have = new Set(known.map((p) => p.email));
  const fresh = emails.filter((e) => !have.has(e)).map((email) => ({ email, role }));
  if (fresh.length) await must(db().from("preapproved").upsert(fresh));
  redirect("/admin?ok=saved");
}

/** Sends the coordinator to Google to choose the account that will create meeting links. */
export async function connectGoogle() {
  await requireAdmin();
  if (!GOOGLE_APP) redirect("/admin");
  const state = randomBytes(24).toString("base64url");
  (await cookies()).set("google_state", state, {
    httpOnly: true, sameSite: "lax", secure: SITE_URL.startsWith("https:"), maxAge: 600, path: "/admin",
  });
  redirect(consentUrl(GOOGLE_APP, GOOGLE_RETURN, state));
}

/** Links already made keep working. */
export async function disconnectGoogle() {
  await requireAdmin();
  const account = await googleAccount();
  if (account) {
    await must(db().from("google_account").delete().eq("id", true));
    await revoke(account.refresh_token).catch((e) => console.error("Google revoke:", e));
  }
  redirect("/admin?ok=saved");
}
