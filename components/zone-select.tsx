"use client";
import { useEffect, useState } from "react";

const COMMON = [
  ["Asia/Ho_Chi_Minh", "Việt Nam"], ["America/Los_Angeles", "Los Angeles, San Francisco, Vancouver"], ["America/Denver", "Denver"],
  ["America/Chicago", "Chicago, Houston, Dallas"], ["America/New_York", "New York, Washington, Toronto"],
  ["Europe/London", "London"], ["Europe/Paris", "Paris, Berlin, Amsterdam, Praha"], ["Asia/Singapore", "Singapore"],
  ["Asia/Seoul", "Seoul"], ["Asia/Tokyo", "Tokyo"], ["Australia/Sydney", "Sydney, Melbourne"], ["Pacific/Auckland", "Auckland"],
];

export function ZoneSelect({ value, onChange, common, all }: { value?: string; onChange?: (z: string) => void; common: string; all: string }) {
  const [zone, setZone] = useState(value ?? "Asia/Ho_Chi_Minh");
  const [others, setOthers] = useState<string[]>([]);
  useEffect(() => {
    // Browsers differ in their lists, so this is filled in only after the page loads.
    setOthers(Intl.supportedValuesOf("timeZone"));
    if (!value) {
      const here = Intl.DateTimeFormat().resolvedOptions().timeZone;
      setZone(here === "Asia/Saigon" ? "Asia/Ho_Chi_Minh" : here);
    }
  }, [value]);
  const known = COMMON.some(([z]) => z === zone);
  return (
    <select id="zone" name="zone" value={zone} onChange={(e) => { setZone(e.target.value); onChange?.(e.target.value); }}>
      {!known && <option value={zone}>{zone.replace(/_/g, " ")}</option>}
      <optgroup label={common}>{COMMON.map(([z, l]) => <option key={z} value={z}>{l}</option>)}</optgroup>
      <optgroup label={all}>
        {others.filter((z) => z !== zone && !COMMON.some(([c]) => c === z)).map((z) => <option key={z} value={z}>{z.replace(/_/g, " ")}</option>)}
      </optgroup>
    </select>
  );
}
