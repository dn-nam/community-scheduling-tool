import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { GOOGLE_APP, SITE_URL } from "@/lib/config";
import { GOOGLE_RETURN } from "@/lib/google";
import { createMeeting, redeemCode } from "@/lib/meet";
import { requireAdmin } from "@/lib/session";
import { db, must } from "@/lib/supabase";

/** Google sends the coordinator back here after they allow the site to create meetings. */
export async function GET(request: Request) {
  await requireAdmin();
  const q = new URL(request.url).searchParams;
  const jar = await cookies();
  const expected = jar.get("google_state")?.value;
  jar.delete({ name: "google_state", path: "/admin" });

  const back = (result: string) => NextResponse.redirect(`${SITE_URL}/admin?${result}`);
  const code = q.get("code");
  if (!GOOGLE_APP || !code || !expected || q.get("state") !== expected) return back("err=google");
  try {
    const { refreshToken, accessToken, email } = await redeemCode(GOOGLE_APP, code, GOOGLE_RETURN);
    // Make one unused meeting now, so a setup mistake shows up here and not at a student's booking.
    await createMeeting(accessToken);
    await must(db().from("google_account").upsert({ id: true, email, refresh_token: refreshToken }));
  } catch (e) {
    console.error("Connecting Google:", e);
    return back("err=google");
  }
  return back("ok=google_on");
}
