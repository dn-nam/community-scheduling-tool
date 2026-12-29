import "server-only";
import { APP_NAME, ORG, SITE_URL } from "./config";
import { autoLinks } from "./google";
import { dict } from "./i18n";
import { makeIcs } from "./ics";
import type { Booking, Profile } from "./session";
import { fmtFull, placeName } from "./time";

const html = (s: string) =>
  s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

type Mail = { to: string; subject: string; lines: string[]; button?: { label: string; url: string }; ics?: string; icsMethod?: string };

/** Sends through Resend. A failed email is logged and never undoes a booking. */
async function send(m: Mail): Promise<boolean> {
  const key = process.env.RESEND_API_KEY, from = process.env.EMAIL_FROM;
  if (!key || !from) {
    console.warn(`Email is not set up, so this was not sent: ${m.subject}`);
    return false;
  }
  const body = `<div style="font-family:Arial,sans-serif;font-size:17px;line-height:1.6;color:#25283a;max-width:520px;margin:auto;padding:24px">
<table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="background:#31acd8;border-radius:14px;margin:0 0 24px"><tr>
<td width="56" style="padding:10px 0 10px 14px"><img src="${html(SITE_URL)}/logo.png" width="56" height="56" alt="" style="display:block"></td>
<td style="padding:10px 14px;font-family:Georgia,serif;font-size:20px;font-weight:bold;color:#25283a">${html(APP_NAME)}</td></tr></table>
${m.lines.map((l) => `<p style="margin:0 0 14px;white-space:pre-line">${html(l)}</p>`).join("\n")}
${m.button ? `<p style="margin:26px 0"><a href="${html(m.button.url)}" style="background:#0f709c;color:#fff;padding:14px 24px;border-radius:99px;text-decoration:none;font-weight:bold">${html(m.button.label)}</a></p>` : ""}
<p style="color:#5a6075;font-size:14px">Quỹ học bổng Đồng Hành · <a href="${ORG.site}" style="color:#0f709c">donghanh.net</a></p></div>`;
  try {
    const res = await fetch(process.env.RESEND_API_URL || "https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: `${APP_NAME} <${from}>`,
        to: [m.to],
        reply_to: process.env.COORDINATOR_EMAIL || undefined,
        subject: m.subject.replace(/[\r\n]+/g, " "),
        html: body,
        text: [...m.lines, m.button ? `${m.button.label}: ${m.button.url}` : ""].join("\n\n"),
        attachments: m.ics
          ? [{ filename: "invite.ics", content: Buffer.from(m.ics).toString("base64"), content_type: `text/calendar; charset=utf-8; method=${m.icsMethod}` }]
          : undefined,
      }),
    });
    if (!res.ok) console.error("Email failed:", res.status, await res.text());
    return res.ok;
  } catch (e) {
    console.error("Email failed:", e);
    return false;
  }
}

export type SessionMail = "booked" | "cancelled" | "reminder";

/** Tells both people about a session, each in their own language and time zone. */
export async function mailSession(kind: SessionMail, b: Booking, mentor: Profile, student: Profile, link: string) {
  const results = await Promise.all(
    [{ me: mentor, other: student }, { me: student, other: mentor }].map(({ me, other }) => {
      const t = dict[me.locale].mail;
      const when = `${fmtFull(b.starts_at, me.time_zone, me.locale)} (${t.zone(placeName(me.time_zone))})`;
      const url = `${SITE_URL}/sessions/${b.id}`;
      const lines = [t.hello(me.full_name), t[kind](other.full_name), when];
      if (b.cancel_reason && kind === "cancelled") lines.push(`${t.reason}: ${b.cancel_reason}`);
      if (kind !== "cancelled") lines.push(`${t.topic}: ${b.topic}`, link ? `${t.link}: ${link}` : t.linkLater, t.change);
      return send({
        to: me.email,
        subject: t.subject[kind](other.full_name),
        lines,
        button: kind === "cancelled" ? { label: t.openSite, url: `${SITE_URL}/home` } : { label: t.open, url },
        icsMethod: kind === "cancelled" ? "CANCEL" : "REQUEST",
        ics:
          kind === "reminder" || !process.env.EMAIL_FROM
            ? undefined
            : makeIcs({
                id: b.id, start: b.starts_at, end: b.ends_at, link,
                title: t.event(other.full_name),
                details: `${t.topic}: ${b.topic}\n${url}`,
                cancelled: kind === "cancelled",
                attendee: { name: me.full_name, email: me.email },
                organizer: process.env.EMAIL_FROM,
              }),
      });
    }),
  );
  return results.every(Boolean);
}

export async function mailApproved(p: Profile) {
  const auto = await autoLinks();
  const t = dict[p.locale].mail;
  await send({
    to: p.email,
    subject: t.approvedSubject,
    lines: [t.hello(p.full_name), p.role === "mentor" ? t.approvedMentor(auto) : t.approvedStudent],
    button: { label: t.openSite, url: `${SITE_URL}/home` },
  });
}

export async function mailWaiting(count: number) {
  const to = process.env.COORDINATOR_EMAIL;
  if (!to) return;
  const t = dict.vi.mail;
  await send({ to, subject: t.waiting(count), lines: [t.waiting(count)], button: { label: t.openSite, url: `${SITE_URL}/admin` } });
}

export async function mailGoogleBroken() {
  const to = process.env.COORDINATOR_EMAIL;
  if (!to) return;
  const t = dict.vi.mail;
  await send({ to, subject: t.googleBrokenSubject, lines: [t.googleBroken], button: { label: t.openSite, url: `${SITE_URL}/admin` } });
}
