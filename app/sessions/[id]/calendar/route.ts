import { loadSession } from "@/lib/sessions";
import { makeIcs } from "@/lib/ics";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const s = await loadSession((await params).id);
  if (!s || s.booking.status !== "confirmed") return new Response("Not found", { status: 404 });
  return new Response(makeIcs(s.invite), {
    headers: { "Content-Type": "text/calendar; charset=utf-8", "Content-Disposition": 'attachment; filename="dong-hanh-mentorship.ics"', "Cache-Control": "private, no-store" },
  });
}
