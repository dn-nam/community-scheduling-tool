import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ADMIN_EMAILS } from "./config";
import { dict, type Locale } from "./i18n";
import { authClient, db, must } from "./supabase";

export type Profile = {
  id: string;
  email: string;
  full_name: string;
  role: "student" | "mentor" | "coordinator";
  status: "pending" | "approved" | "blocked";
  is_admin: boolean;
  time_zone: string;
  locale: Locale;
  about: string;
  created_at: string;
};

export type Mentor = {
  id: string;
  headline: string;
  bio: string;
  meeting_link: string;
  session_minutes: number;
  max_per_week: number;
  weekly_hours: { day: number; start: number; end: number }[];
};

export type Booking = {
  id: string;
  mentor_id: string;
  student_id: string;
  starts_at: string;
  ends_at: string;
  topic: string;
  status: "confirmed" | "cancelled";
  cancelled_by: "mentor" | "student" | "coordinator" | null;
  cancel_reason: string;
  reminded_at: string | null;
  /** Made by Google Meet for this session; empty when the mentor uses their own link. */
  meeting_link: string;
};

export const getUser = cache(async () => {
  const { data } = await (await authClient()).auth.getUser();
  return data.user?.email ? { id: data.user.id, email: data.user.email.toLowerCase() } : null;
});

export const getMe = cache(async (): Promise<Profile | null> => {
  const user = await getUser();
  if (!user) return null;
  const me = (await must(db().from("profiles").select("*").eq("id", user.id).maybeSingle())) as Profile | null;
  if (me && ADMIN_EMAILS.includes(user.email)) {
    me.is_admin = true;
    me.status = "approved";
  }
  return me;
});

/** The signed-in person, or a redirect to whichever step they still have to finish. */
export async function requireMe(): Promise<Profile> {
  if (!(await getUser())) redirect("/");
  const me = await getMe();
  if (!me) redirect("/welcome");
  return me;
}

export async function requireApproved() {
  const me = await requireMe();
  if (me.status !== "approved") redirect("/home");
  return me;
}

export async function requireAdmin() {
  const me = await requireMe();
  if (!me.is_admin || me.status !== "approved") redirect("/home");
  return me;
}

export async function getLocale(): Promise<Locale> {
  const saved = (await cookies()).get("lang")?.value;
  if (saved === "vi" || saved === "en") return saved;
  return (await getMe())?.locale ?? "vi";
}

export async function getText() {
  const locale = await getLocale();
  return { locale, t: dict[locale] };
}
