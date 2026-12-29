import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { SlotPicker } from "@/components/slot-picker";
import { Notice, type Query } from "@/components/ui";
import { mentorWithSlots } from "@/lib/data";
import { getText, requireApproved } from "@/lib/session";
import { fmtDay, fmtTime, placeName } from "@/lib/time";

export default async function MentorPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Query }) {
  const me = await requireApproved();
  if (me.role !== "student") redirect("/home");
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const found = await mentorWithSlots(id, me.id);
  if (!found) notFound();
  const { t, locale } = await getText();
  const { profile, mentor, slots } = found;
  return (
    <main>
      <p><Link href="/home">{t.back}</Link></p>
      <h1>{profile.full_name}</h1>
      <p>{mentor.headline}</p>
      {mentor.bio && <p style={{ whiteSpace: "pre-line" }}>{mentor.bio}</p>}
      <p className="soft">{mentor.session_minutes} {t.minutes}, {placeName(profile.time_zone)}</p>
      <Notice q={searchParams} t={t} />
      {slots.length ? (
        <div className="card">
          <SlotPicker
            key={slots[0]}
            mentor={id}
            slots={slots.map((iso) => ({
              iso, day: fmtDay(iso, me.time_zone, locale), time: fmtTime(iso, me.time_zone, locale),
              theirDay: fmtDay(iso, profile.time_zone, locale), theirTime: fmtTime(iso, profile.time_zone, locale),
            }))}
            l={{
              pickDay: t.pickDay, pickTime: t.pickTime, timesIn: t.timesIn(placeName(me.time_zone)), topic: t.topic,
              topicHint: t.topicHint, book: t.book, yourTime: t.yourTime, theirTime: t.theirTime(profile.full_name),
            }}
          />
        </div>
      ) : (
        <p className="note warn">{t.noSlots}</p>
      )}
    </main>
  );
}
