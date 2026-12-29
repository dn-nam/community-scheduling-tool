import assert from "node:assert/strict";
import { test } from "node:test";
import { cleanWindows, openSlots, weekOf, type SlotInput } from "../lib/slots.ts";

const base: SlotInput = {
  zone: "America/New_York",
  windows: [{ day: 2, start: 19 * 60, end: 21 * 60 }], // Tuesday 19:00-21:00
  timeOff: [], sessionMinutes: 60, maxPerWeek: 5, mentorBusy: [],
  noticeHours: 24, horizonDays: 14, now: new Date("2027-03-08T12:00:00Z"), // Monday
};

test("hours stay put for the mentor when US clocks change", () => {
  // Clocks move forward on Sunday 14 March 2027: 19:00 is 00:00Z before and 23:00Z after.
  assert.deepEqual(openSlots(base), [
    "2027-03-10T00:00:00.000Z", "2027-03-10T01:00:00.000Z",
    "2027-03-16T23:00:00.000Z", "2027-03-17T00:00:00.000Z",
  ]);
});

test("a time that does not exist on clock-change day is not offered", () => {
  const s = openSlots({ ...base, windows: [{ day: 7, start: 120, end: 240 }], horizonDays: 7 });
  assert.deepEqual(s, ["2027-03-14T07:00:00.000Z"]); // only 03:00, as 02:00 is skipped
});

test("clocks going back do not create overlapping or duplicate slots", () => {
  const s = openSlots({ ...base, now: new Date("2027-11-03T12:00:00Z"), horizonDays: 5, windows: [{ day: 7, start: 0, end: 240 }] });
  assert.equal(new Set(s).size, s.length);
  for (let i = 1; i < s.length; i++) assert.ok(Date.parse(s[i]) - Date.parse(s[i - 1]) >= 3_600_000);
});

test("half-hour zones and late evenings", () => {
  const s = openSlots({ ...base, zone: "Australia/Adelaide", windows: [{ day: 5, start: 23 * 60, end: 1440 }], horizonDays: 5 });
  assert.deepEqual(s, ["2027-03-12T12:30:00.000Z"]);
});

test("booked times are removed for mentor and student", () => {
  const busy = [{ start: "2027-03-10T00:00:00Z", end: "2027-03-10T01:00:00Z" }];
  assert.equal(openSlots({ ...base, mentorBusy: busy })[0], "2027-03-10T01:00:00.000Z");
  assert.equal(openSlots({ ...base, studentBusy: busy })[0], "2027-03-10T01:00:00.000Z");
  const partial = [{ start: "2027-03-10T00:30:00Z", end: "2027-03-10T01:15:00Z" }];
  assert.equal(openSlots({ ...base, mentorBusy: partial })[0], "2027-03-16T23:00:00.000Z");
});

test("weekly limit closes only the full week", () => {
  const mentorBusy = [{ start: "2027-03-10T00:00:00Z", end: "2027-03-10T01:00:00Z" }];
  assert.deepEqual(openSlots({ ...base, maxPerWeek: 1, mentorBusy }), ["2027-03-16T23:00:00.000Z", "2027-03-17T00:00:00.000Z"]);
});

test("days off use the mentor's date, both ends included", () => {
  const s = openSlots({ ...base, timeOff: [{ first_day: "2027-03-09", last_day: "2027-03-09" }] });
  assert.equal(s[0], "2027-03-16T23:00:00.000Z");
});

test("notice period hides times that are too soon", () => {
  assert.equal(openSlots({ ...base, now: new Date("2027-03-09T00:30:00Z") })[0], "2027-03-10T01:00:00.000Z");
});

test("the week is the mentor's own week", () => {
  // Monday 03:00Z is still Sunday evening in New York.
  assert.equal(weekOf("2027-03-08T03:00:00Z", "America/New_York").start, "2027-03-01T05:00:00.000Z");
});

test("bad weekly hours are refused", () => {
  assert.equal(cleanWindows("x"), null);
  assert.equal(cleanWindows([{ day: 8, start: 0, end: 60 }]), null);
  assert.equal(cleanWindows([{ day: 1, start: 60, end: 60 }]), null);
  assert.equal(cleanWindows([{ day: 1, start: 0, end: 90 }, { day: 1, start: 60, end: 120 }]), null);
  assert.deepEqual(cleanWindows([{ day: 1, start: 60, end: 120 }, { day: 1, start: 0, end: 60 }]), [
    { day: 1, start: 0, end: 60 }, { day: 1, start: 60, end: 120 }]);
});
