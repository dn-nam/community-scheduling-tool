import type { Text } from "@/lib/i18n";
import type { Booking, Profile } from "@/lib/session";
import type { Locale } from "@/lib/i18n";
import { fmtDay, fmtTime, placeName } from "@/lib/time";

export type Query = Promise<{ ok?: string; err?: string }>;

/** Shows the result of the last action, taken from ?ok= or ?err= in the address. */
export async function Notice({ q, t }: { q: Query; t: Text }) {
  const { ok, err } = await q;
  const key = err ?? ok;
  if (!key || !Object.hasOwn(t.msg, key)) return null;
  return <p className={err ? "note bad" : "note"} role={err ? "alert" : "status"}>{t.msg[key as keyof Text["msg"]]}</p>;
}

export function Clocks({ iso, me, other, t, locale }: { iso: string; me: Profile; other: Profile; t: Text; locale: Locale }) {
  const clock = (zone: string, label: string, mine: boolean) => (
    <div className={mine ? "mine" : ""}>
      <span>{label}</span>
      <b>{fmtTime(iso, zone, locale)}</b>
      <span>{fmtDay(iso, zone, locale)}</span>
      <span className="soft">{placeName(zone)}</span>
    </div>
  );
  return <div className="clocks">{clock(me.time_zone, t.yourTime, true)}{clock(other.time_zone, t.theirTime(other.full_name), false)}</div>;
}

export function SessionCard({ b, me, other, t, locale }: { b: Booking; me: Profile; other: Profile; t: Text; locale: Locale }) {
  return (
    <a className="card mentor" href={`/sessions/${b.id}`}>
      <p className="when">{fmtTime(b.starts_at, me.time_zone, locale)}, {fmtDay(b.starts_at, me.time_zone, locale)}</p>
      <h3>{t.with} {other.full_name}</h3>
      <p className="soft">{b.topic}</p>
    </a>
  );
}
