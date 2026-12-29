import Link from "next/link";
import { redirect } from "next/navigation";
import { Notice, SessionCard, type Query } from "@/components/ui";
import { mentorsWithSlots, upcomingFor } from "@/lib/data";
import { autoLinks } from "@/lib/google";
import { getText, requireMe, type Mentor } from "@/lib/session";
import { db, must } from "@/lib/supabase";
import { fmtDay, fmtTime } from "@/lib/time";

export default async function Home({ searchParams }: { searchParams: Query }) {
  const me = await requireMe();
  const { t, locale } = await getText();
  if (me.status !== "approved")
    return (
      <main className="narrow">
        <Notice q={searchParams} t={t} />
        <h1>{me.status === "blocked" ? t.blockedTitle : t.waitTitle}</h1>
        <p>{me.status === "blocked" ? t.blockedText : t.waitText}</p>
        {me.status === "pending" && me.role === "mentor" && (
          <>
            <p>{t.waitMentor}</p>
            <Link className="btn" href="/hours">{t.myHours}</Link>
          </>
        )}
      </main>
    );
  if (me.role === "coordinator") redirect("/admin");

  const { rows, who } = await upcomingFor(me);
  const sessions = (
    <section>
      <h2>{t.yourSessions}</h2>
      {rows.length ? (
        rows.map((b) => <SessionCard key={b.id} b={b} me={me} other={who.get(me.role === "mentor" ? b.student_id : b.mentor_id)!} t={t} locale={locale} />)
      ) : (
        <p className="soft">{me.role === "mentor" ? t.noSessionsMentor : t.noSessionsStudent}</p>
      )}
    </section>
  );

  if (me.role === "mentor") {
    const m = (await must(db().from("mentors").select("*").eq("id", me.id).maybeSingle())) as Mentor | null;
    const auto = await autoLinks();
    const ready = !!m && (!!m.meeting_link || auto) && m.weekly_hours.length > 0;
    return (
      <main>
        <Notice q={searchParams} t={t} />
        <div className={ready ? "note" : "note warn"}>
          <p>{ready ? t.ready : t.setupNeeded(auto)}</p>
          <Link className={ready ? "btn ghost" : "btn"} href="/hours">{t.editHours}</Link>
        </div>
        {sessions}
      </main>
    );
  }

  const mentors = (await mentorsWithSlots(me.id))
    .filter((m) => m.slots.length > 0)
    .sort((a, b) => a.slots[0].localeCompare(b.slots[0]));
  return (
    <main>
      <Notice q={searchParams} t={t} />
      {sessions}
      <section>
        <h2>{t.chooseMentor}</h2>
        {!mentors.length && <p className="soft">{t.noMentors}</p>}
        {mentors.map((m) => (
          <Link className="card mentor" key={m.profile.id} href={`/mentors/${m.profile.id}`}>
            <h3>{m.profile.full_name}</h3>
            <p>{m.mentor.headline}</p>
            <p className="soft">{t.nextFree}: <span className="when">{fmtTime(m.slots[0], me.time_zone, locale)}, {fmtDay(m.slots[0], me.time_zone, locale)}</span></p>
          </Link>
        ))}
      </section>
    </main>
  );
}
