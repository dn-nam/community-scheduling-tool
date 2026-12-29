"use client";
import { DateTime } from "luxon";
import { useActionState, useState } from "react";
import { saveHours } from "@/app/actions";
import { dict, type Locale } from "@/lib/i18n";
import type { Mentor } from "@/lib/session";
import type { Window } from "@/lib/slots";
import { Submit } from "./submit";
import { ZoneSelect } from "./zone-select";

const VN = "Asia/Ho_Chi_Minh";

export function HoursForm({ mentor, zone: savedZone, locale, autoLink }: { mentor: Mentor; zone: string; locale: Locale; autoLink: boolean }) {
  const t = dict[locale];
  const [error, action] = useActionState(saveHours, null);
  const [zone, setZone] = useState(savedZone);
  const [hours, setHours] = useState<Window[]>(mentor.weekly_hours);
  const [f, setF] = useState({
    length: String(mentor.session_minutes), perWeek: String(mentor.max_per_week),
    link: mentor.meeting_link, headline: mentor.headline, bio: mentor.bio,
  });
  const bind = (k: keyof typeof f) => ({
    id: k, name: k, value: f[k],
    onChange: (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value }),
  });

  const clock = (m: number) => {
    const d = DateTime.fromObject({ hour: Math.floor(m / 60) % 24, minute: m % 60 });
    return d.toFormat(locale === "vi" ? "HH:mm" : "h:mm a", { locale: "en" });
  };
  /** The same hours next week, as seen in Vietnam. */
  const inVietnam = (w: Window) => {
    const day = DateTime.now().setZone(zone).startOf("day").plus({ weeks: 1 }).set({ weekday: w.day as 1 });
    const at = (m: number) => day.set({ hour: Math.floor(m / 60) % 24, minute: m % 60 }).plus({ days: m >= 1440 ? 1 : 0 }).setZone(VN);
    const a = at(w.start), b = at(w.end);
    return `${t.days[a.weekday - 1]} ${clock(a.hour * 60 + a.minute)} – ${b.hasSame(a, "day") ? "" : `${t.days[b.weekday - 1]} `}${clock(b.hour * 60 + b.minute)}`;
  };
  const replace = (old: Window, next: Window | null) =>
    setHours(hours.flatMap((w) => (w === old ? (next ? [next] : []) : [w])));
  const addTo = (day: number) => {
    const last = Math.max(0, ...hours.filter((w) => w.day === day).map((w) => w.end));
    const start = last === 0 ? 19 * 60 : last <= 1380 ? last : 0;
    setHours([...hours, { day, start, end: start + 60 }]);
  };

  let broken = false;
  return (
    <form action={action} className="stack">
      {error && <p className="note bad" role="alert">{t.msg[error as "form" | "link"]}</p>}
      <input type="hidden" name="hours" value={JSON.stringify(hours)} />
      <div className="card">
        <label htmlFor="zone">{t.zone}</label>
        <ZoneSelect value={zone} onChange={setZone} common={t.commonZones} all={t.allZones} />
      </div>
      <fieldset className="card">
        <legend>{t.weekly}</legend>
        <p className="hint">{t.weeklyHint}</p>
        {t.days.map((name, i) => {
          const day = i + 1;
          const mine = hours.filter((w) => w.day === day);
          const overlap = mine.some((a) => mine.some((b) => a !== b && a.start < b.end && b.start < a.end));
          if (overlap) broken = true;
          return (
            <div className="dayrow" key={day}>
              <label>
                <input type="checkbox" checked={mine.length > 0} onChange={() => (mine.length ? setHours(hours.filter((w) => w.day !== day)) : addTo(day))} />
                {name}
              </label>
              {mine.map((w, n) => {
                const short = w.end - w.start < Number(f.length);
                if (short) broken = true;
                return (
                  <div key={n}>
                    <div className="range">
                      <select aria-label={`${name}, ${t.from}`} value={w.start}
                        onChange={(e) => { const start = Number(e.target.value); replace(w, { day, start, end: w.end > start ? w.end : Math.min(1440, start + 60) }); }}>
                        {Array.from({ length: 48 }, (_, k) => k * 30).map((m) => <option key={m} value={m}>{clock(m)}</option>)}
                      </select>
                      <span>{t.to}</span>
                      <select aria-label={`${name}, ${t.to}`} value={w.end} onChange={(e) => replace(w, { ...w, end: Number(e.target.value) })}>
                        {Array.from({ length: 48 }, (_, k) => (k + 1) * 30).filter((m) => m > w.start).map((m) => <option key={m} value={m}>{m === 1440 && locale === "vi" ? "24:00" : clock(m)}</option>)}
                      </select>
                      <button type="button" className="plain" aria-label={`${t.remove}: ${name} ${clock(w.start)}`} onClick={() => replace(w, null)}>{t.remove}</button>
                    </div>
                    {short ? <p className="problem">{t.tooShort}</p> : zone !== VN && <p className="vn">{t.inVietnam}: {inVietnam(w)}</p>}
                  </div>
                );
              })}
              {overlap && <p className="problem">{t.overlap}</p>}
              {mine.length > 0 && <button type="button" className="plain" onClick={() => addTo(day)}>{t.addTime}</button>}
            </div>
          );
        })}
      </fieldset>
      <div className="card stack">
        <div>
          <label htmlFor="link">{t.link}</label>
          <p className="hint" id="link-hint">{autoLink ? t.linkHintAuto : t.linkHint}</p>
          <input {...bind("link")} type="url" inputMode="url" placeholder="https://" maxLength={500} aria-describedby="link-hint" />
        </div>
        <div className="choices">
          <div>
            <label htmlFor="length">{t.length}</label>
            <select {...bind("length")}>{[30, 45, 60].map((m) => <option key={m} value={m}>{m} {t.minutes}</option>)}</select>
          </div>
          <div>
            <label htmlFor="perWeek">{t.perWeek}</label>
            <select {...bind("perWeek")}>{[1, 2, 3, 5, 10].map((n) => <option key={n} value={n}>{t.sessions(n)}</option>)}</select>
          </div>
        </div>
        <div>
          <label htmlFor="headline">{t.headline}</label>
          <p className="hint" id="headline-hint">{t.headlineHint}</p>
          <input {...bind("headline")} maxLength={120} aria-describedby="headline-hint" />
        </div>
        <div>
          <label htmlFor="bio">{t.bio}</label>
          <p className="hint" id="bio-hint">{t.bioHint}</p>
          <textarea {...bind("bio")} maxLength={1000} aria-describedby="bio-hint" />
        </div>
      </div>
      <Submit className="wide" disabled={broken}>{t.save}</Submit>
    </form>
  );
}
