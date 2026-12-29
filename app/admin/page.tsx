import Link from "next/link";
import { connectGoogle, disconnectGoogle, preapprove, setPerson } from "@/app/actions";
import { Submit } from "@/components/submit";
import { Notice, type Query } from "@/components/ui";
import { everything } from "@/lib/data";
import { GOOGLE_APP } from "@/lib/config";
import { googleAccount, googleWorks } from "@/lib/google";
import { getText, requireAdmin, type Booking, type Profile } from "@/lib/session";
import { db, must } from "@/lib/supabase";
import { fmtDay, fmtTime } from "@/lib/time";

export default async function Admin({ searchParams }: { searchParams: Query }) {
  const me = await requireAdmin();
  const { t, locale } = await getText();
  const monthAgo = new Date(Date.now() - 30 * 86_400_000).toISOString();
  const [everyone, invited, bookings, google, works] = await Promise.all([
    everything("profiles", "id") as Promise<unknown> as Promise<Profile[]>,
    everything("preapproved", "email"),
    must(db().from("bookings").select("*").gte("starts_at", monthAgo).order("starts_at", { ascending: false })) as Promise<Booking[]>,
    googleAccount(),
    googleWorks(),
  ]);
  everyone.sort((a, b) => a.full_name.localeCompare(b.full_name, "vi"));
  const who = new Map(everyone.map((p) => [p.id, p]));
  const now = new Date().toISOString();
  const waiting = everyone.filter((p) => p.status === "pending");
  const rest = everyone.filter((p) => p.status !== "pending");
  const next = bookings.filter((b) => Date.parse(b.ends_at) >= Date.parse(now) && b.status === "confirmed").reverse();
  const recent = bookings.filter((b) => !next.includes(b));

  const act = (p: Profile, what: string, label: string, style = "ghost") => (
    <form action={setPerson}>
      <input type="hidden" name="id" value={p.id} />
      <Submit className={`slim ${style}`}>{label}</Submit>
      <input type="hidden" name="do" value={what} />
    </form>
  );
  const session = (b: Booking) => (
    <div className="person row between" key={b.id}>
      <p>
        <span className="when">{fmtTime(b.starts_at, me.time_zone, locale)}, {fmtDay(b.starts_at, me.time_zone, locale)}</span><br />
        <Link href={`/sessions/${b.id}`}>{who.get(b.mentor_id)?.full_name} – {who.get(b.student_id)?.full_name}</Link>
      </p>
      {b.status === "cancelled" && <span className="tag blocked">{t.cancelled}</span>}
    </div>
  );

  return (
    <main>
      <h1>{t.admin}</h1>
      <Notice q={searchParams} t={t} />
      <section className="card">
        <h2>{t.waiting}{waiting.length > 0 && ` (${waiting.length})`}</h2>
        {!waiting.length && <p className="soft">{t.nobodyWaiting}</p>}
        {waiting.map((p) => (
          <div className="person" key={p.id}>
            <p><strong>{p.full_name}</strong> <span className="tag pending">{t[p.role]}</span></p>
            <p className="soft">{p.email}</p>
            <p>{p.about}</p>
            <div className="row" style={{ marginTop: ".6rem" }}>{act(p, "approve", t.approve, "")}{act(p, "block", t.decline)}</div>
          </div>
        ))}
      </section>
      <section className="card">
        <h2>{t.preapprove}</h2>
        <p className="hint" id="emails-hint">{t.preapproveHint}</p>
        <form action={preapprove} className="stack">
          <textarea name="emails" aria-label={t.preapprove} aria-describedby="emails-hint" required placeholder={"an@example.com\nbinh@example.com"} />
          <fieldset>
            <legend>{t.preapproveAs}</legend>
            <div className="choices">
              <label className="choice"><input type="radio" name="role" value="student" defaultChecked /><span>{t.student}</span></label>
              <label className="choice"><input type="radio" name="role" value="mentor" /><span>{t.mentor}</span></label>
            </div>
          </fieldset>
          <Submit>{t.add}</Submit>
        </form>
        {invited.length > 0 && <p className="soft" style={{ marginTop: "1rem" }}>{t.preapprovedList(invited.length)}</p>}
      </section>
      <section className="card">
        <h2>{t.allSessions}</h2>
        <h3>{t.upcoming}</h3>
        {next.length ? next.map(session) : <p className="soft">{t.none}</p>}
        <details>
          <summary>{t.recent} ({recent.length})</summary>
          {recent.map(session)}
        </details>
      </section>
      <section className="card">
        <h2>{t.allPeople} ({rest.length})</h2>
        {rest.map((p) => (
          <div className="person" key={p.id}>
            <div className="row between">
              <p><strong>{p.full_name}</strong><br /><span className="soft">{p.email}</span></p>
              <p><span className={`tag ${p.status}`}>{t[p.role]}: {t.statuses[p.status]}</span></p>
            </div>
            {p.id !== me.id && (
              <details>
                <summary>{t.manage}</summary>
                <div className="stack">
                  {p.status === "approved" ? (
                    <>
                      {act(p, p.is_admin ? "unadmin" : "admin", p.is_admin ? t.removeAdmin : t.makeAdmin)}
                      <div><p className="hint">{t.blockHint}</p>{act(p, "block", t.block, "danger")}</div>
                    </>
                  ) : (
                    <>
                      {act(p, "approve", t.unblock)}
                      <div><p className="hint">{t.delHint}</p>{act(p, "delete", t.del, "danger")}</div>
                    </>
                  )}
                </div>
              </details>
            )}
          </div>
        ))}
      </section>
      {GOOGLE_APP && (
        <section className="card">
          <h2>{t.meetTitle}</h2>
          <p className="hint">{t.meetHint}</p>
          {google && <p className={works ? "note" : "note bad"}>{works ? t.meetOn(google.email) : t.meetBroken(google.email)}</p>}
          <div className="row">
            {!(google && works) && <form action={connectGoogle}><Submit>{google ? t.meetAgain : t.meetConnect}</Submit></form>}
            {google && <form action={disconnectGoogle}><Submit className="slim ghost">{t.meetDisconnect}</Submit></form>}
          </div>
        </section>
      )}
      <section className="card">
        <h2>{t.download}</h2>
        <p className="hint">{t.downloadHint}</p>
        <div className="row">
          <a className="btn ghost slim" href="/admin/export?what=people">{t.csvPeople}</a>
          <a className="btn ghost slim" href="/admin/export?what=sessions">{t.csvSessions}</a>
          <a className="btn ghost slim" href="/admin/export?what=all">{t.jsonAll}</a>
        </div>
      </section>
    </main>
  );
}
