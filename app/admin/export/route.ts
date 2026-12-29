import { everything } from "@/lib/data";
import { requireAdmin } from "@/lib/session";

type Row = Record<string, unknown>;

function csv(rows: Row[], cols: string[]) {
  const cell = (v: unknown) => {
    let s = v == null ? "" : String(v);
    if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`; // stops Excel from running typed text as a formula
    return `"${s.replace(/"/g, '""')}"`;
  };
  return "\uFEFF" + [cols.join(","), ...rows.map((r) => cols.map((c) => cell(r[c])).join(","))].join("\r\n");
}

export async function GET(request: Request) {
  await requireAdmin();
  const what = new URL(request.url).searchParams.get("what");
  const day = new Date().toISOString().slice(0, 10);
  const file = (body: string, name: string, type: string) =>
    new Response(body, { headers: { "Content-Type": type, "Content-Disposition": `attachment; filename="${name}"`, "Cache-Control": "no-store" } });

  const [profiles, bookings] = await Promise.all([everything("profiles", "id"), everything("bookings", "id")]);
  if (what === "people")
    return file(csv(profiles, ["full_name", "email", "role", "status", "time_zone", "about", "created_at"]), `people-${day}.csv`, "text/csv; charset=utf-8");
  if (what === "sessions") {
    const name = new Map(profiles.map((p) => [p.id, p.full_name]));
    const rows = bookings.map((b) => ({ ...b, mentor: name.get(b.mentor_id), student: name.get(b.student_id) }));
    return file(csv(rows, ["starts_at", "ends_at", "mentor", "student", "topic", "status", "cancelled_by", "cancel_reason"]), `sessions-${day}.csv`, "text/csv; charset=utf-8");
  }
  const [mentors, time_off, preapproved] = await Promise.all([everything("mentors", "id"), everything("time_off", "id"), everything("preapproved", "email")]);
  return file(JSON.stringify({ profiles, mentors, time_off, preapproved, bookings }, null, 2), `backup-${day}.json`, "application/json");
}
