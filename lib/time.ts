import { DateTime, IANAZone } from "luxon";
import type { Locale } from "./i18n";

const at = (iso: string, zone: string, l: Locale) => DateTime.fromISO(iso, { zone }).setLocale(l);
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export const validZone = (z: string) => IANAZone.isValidZone(z);

export const fmtTime = (iso: string, zone: string, l: Locale) =>
  at(iso, zone, l).toFormat(l === "vi" ? "HH:mm" : "h:mm a");

export const fmtDay = (iso: string, zone: string, l: Locale) =>
  cap(at(iso, zone, l).toFormat(l === "vi" ? "cccc, d/M" : "cccc, LLL d"));

export const fmtFull = (iso: string, zone: string, l: Locale) =>
  `${fmtTime(iso, zone, l)}, ${cap(at(iso, zone, l).toFormat(l === "vi" ? "cccc d/M/yyyy" : "cccc LLL d, yyyy"))}`;

/** "Asia/Ho_Chi_Minh" -> "Việt Nam", "America/New_York" -> "New York". */
export function placeName(zone: string) {
  if (zone === "Asia/Ho_Chi_Minh" || zone === "Asia/Saigon") return "Việt Nam";
  return zone.split("/").pop()!.replace(/_/g, " ");
}
