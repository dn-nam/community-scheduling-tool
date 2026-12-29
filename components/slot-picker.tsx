"use client";
import { useState } from "react";
import { bookSlot } from "@/app/actions";
import { Submit } from "./submit";

export type Slot = { iso: string; day: string; time: string; theirDay: string; theirTime: string };
type Labels = Record<"pickDay" | "pickTime" | "timesIn" | "topic" | "topicHint" | "book" | "yourTime" | "theirTime", string>;

export function SlotPicker({ mentor, slots, l }: { mentor: string; slots: Slot[]; l: Labels }) {
  const days = [...new Set(slots.map((s) => s.day))];
  const [day, setDay] = useState(days[0]);
  const [picked, setPicked] = useState<Slot | null>(null);
  return (
    <form action={bookSlot} className="stack">
      <input type="hidden" name="mentor" value={mentor} />
      <fieldset>
        <legend>{l.pickDay}</legend>
        <div className="days">
          {days.map((d) => (
            <label className="choice" key={d}>
              <input type="radio" name="day" checked={d === day} onChange={() => { setDay(d); setPicked(null); }} />
              <span>{d}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend>{l.pickTime} <span className="soft small">({l.timesIn})</span></legend>
        <div className="times">
          {slots.filter((s) => s.day === day).map((s) => (
            <label className="choice" key={s.iso}>
              <input type="radio" name="start" value={s.iso} required checked={picked?.iso === s.iso} onChange={() => setPicked(s)} />
              <span>{s.time}</span>
            </label>
          ))}
        </div>
      </fieldset>
      {picked && (
        <>
          <div className="clocks" aria-live="polite">
            <div className="mine"><span>{l.yourTime}</span><b>{picked.time}</b><span>{picked.day}</span></div>
            <div><span>{l.theirTime}</span><b>{picked.theirTime}</b><span>{picked.theirDay}</span></div>
          </div>
          <div>
            <label htmlFor="topic">{l.topic}</label>
            <p className="hint" id="topic-hint">{l.topicHint}</p>
            <textarea id="topic" name="topic" required maxLength={500} aria-describedby="topic-hint" />
          </div>
          <Submit className="wide">{l.book}</Submit>
        </>
      )}
    </form>
  );
}
