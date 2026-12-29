import { redirect } from "next/navigation";
import { addTimeOff, removeTimeOff } from "@/app/actions";
import { HoursForm } from "@/components/hours-form";
import { Submit } from "@/components/submit";
import { Notice, type Query } from "@/components/ui";
import { autoLinks } from "@/lib/google";
import { getText, requireMe, type Mentor } from "@/lib/session";
import { db, must } from "@/lib/supabase";

export default async function Hours({ searchParams }: { searchParams: Query }) {
  const me = await requireMe();
  if (me.role !== "mentor" || me.status === "blocked") redirect("/home");
  const { t, locale } = await getText();
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: me.time_zone }).format(new Date());
  const [mentor, off, auto] = await Promise.all([
    must(db().from("mentors").select("*").eq("id", me.id).maybeSingle()) as Promise<Mentor | null>,
    must(db().from("time_off").select("*").eq("mentor_id", me.id).gte("last_day", today).order("first_day")) as Promise<{ id: string; first_day: string; last_day: string }[]>,
    autoLinks(),
  ]);
  const show = (d: string) => d.split("-").reverse().join("/");
  return (
    <main>
      <h1>{t.hoursTitle}</h1>
      <p className="soft">{t.hoursIntro}</p>
      <Notice q={searchParams} t={t} />
      <section>
        <HoursForm
          mentor={mentor ?? { id: me.id, headline: "", bio: "", meeting_link: "", session_minutes: 60, max_per_week: 2, weekly_hours: [] }}
          zone={me.time_zone} locale={locale} autoLink={auto}
        />
      </section>
      <section className="card">
        <h2>{t.timeOff}</h2>
        <p className="hint">{t.timeOffHint}</p>
        {off.map((o) => (
          <form action={removeTimeOff} key={o.id} className="row between person">
            <input type="hidden" name="id" value={o.id} />
            <span className="when">{show(o.first_day)}{o.last_day !== o.first_day && ` – ${show(o.last_day)}`}</span>
            <button className="plain">{t.remove}</button>
          </form>
        ))}
        <form action={addTimeOff} className="stack">
          <div className="choices dates">
            <div><label htmlFor="first">{t.firstDay}</label><input id="first" name="first" type="date" min={today} required /></div>
            <div><label htmlFor="last">{t.lastDay}</label><input id="last" name="last" type="date" min={today} required /></div>
          </div>
          <Submit className="ghost">{t.addTimeOff}</Submit>
        </form>
      </section>
    </main>
  );
}
