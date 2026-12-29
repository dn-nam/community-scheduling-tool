import Link from "next/link";
import { notFound } from "next/navigation";
import { cancelSession } from "@/app/actions";
import { Submit } from "@/components/submit";
import { Clocks, Notice, type Query } from "@/components/ui";
import { googleCalendarUrl } from "@/lib/ics";
import { getText } from "@/lib/session";
import { loadSession } from "@/lib/sessions";

export default async function SessionPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Query }) {
  const s = await loadSession((await params).id);
  if (!s) notFound();
  const { t, locale } = await getText();
  const { booking: b, me, mentor, student } = s;
  const watching = me.id !== mentor.id && me.id !== student.id;
  const live = b.status === "confirmed" && Date.parse(b.ends_at) > Date.now();
  const minutes = (Date.parse(b.ends_at) - Date.parse(b.starts_at)) / 60_000;
  return (
    <main>
      <p><Link href={watching ? "/admin" : "/home"}>{t.back}</Link></p>
      {live && <Notice q={searchParams} t={t} />}
      {b.status === "cancelled" && <p className="note bad">{t.cancelled}{b.cancel_reason && `: ${b.cancel_reason}`}</p>}
      {b.status === "confirmed" && !live && <p className="note">{t.past}</p>}
      <h1>{t.session} {watching ? `${mentor.full_name} – ${student.full_name}` : `${t.with} ${s.other.full_name}`}</h1>
      <p className="soft">{minutes} {t.minutes}</p>
      <Clocks iso={b.starts_at} me={me} other={s.other} t={t} locale={locale} />
      <p style={{ whiteSpace: "pre-line", overflowWrap: "anywhere" }}>{b.topic}</p>
      {live && (
        <>
          <div className="stack" style={{ margin: "1.5rem 0" }}>
            {s.link ? <a className="btn wide" href={s.link} target="_blank" rel="noopener noreferrer">{t.join}</a> : <p className="note warn">{t.noLinkYet}</p>}
            {!watching && (
              <div className="row">
                <a className="btn ghost slim" href={googleCalendarUrl(s.invite)} target="_blank" rel="noopener noreferrer">{t.addGoogle}</a>
                <a className="btn ghost slim" href={`/sessions/${b.id}/calendar`}>{t.addOther}</a>
              </div>
            )}
          </div>
          {Date.parse(b.starts_at) > Date.now() && (
            <details>
              <summary>{t.cancel}</summary>
              <form action={cancelSession} className="card stack">
                <input type="hidden" name="id" value={b.id} />
                <p>{t.cancelNote}</p>
                <div>
                  <label htmlFor="reason">{t.cancelWhy}</label>
                  <input id="reason" name="reason" maxLength={300} />
                </div>
                <Submit className="danger wide">{t.cancelSure}</Submit>
              </form>
            </details>
          )}
        </>
      )}
    </main>
  );
}
