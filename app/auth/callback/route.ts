import { NextResponse } from "next/server";
import { SITE_URL } from "@/lib/config";
import { authClient } from "@/lib/supabase";

/** Google sends people back here. */
export async function GET(request: Request) {
  const code = new URL(request.url).searchParams.get("code");
  if (code) {
    const { error } = await (await authClient()).auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(`${SITE_URL}/home`);
  }
  return NextResponse.redirect(`${SITE_URL}/?err=login`);
}
