import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { consentUrl, createMeeting, redeemCode } from "../lib/meet.ts";

const app = { id: "app-id", secret: "app-secret" };
const MEET = "https://www.googleapis.com/auth/meetings.space.created";
const realFetch = globalThis.fetch;
afterEach(() => { globalThis.fetch = realFetch; });

function google(status: number, body: unknown) {
  const calls: { url: string; init: RequestInit }[] = [];
  globalThis.fetch = async (url, init) => {
    calls.push({ url: String(url), init: init! });
    return Response.json(body, { status });
  };
  return calls;
}

test("asks Google for a lasting permission to create meetings only", () => {
  const q = new URL(consentUrl(app, "https://site.test/admin/google", "abc")).searchParams;
  assert.equal(q.get("access_type"), "offline");
  assert.match(q.get("prompt")!, /consent/);
  assert.equal(q.get("state"), "abc");
  assert.equal(q.get("scope"), `openid email ${MEET}`);
});

test("meetings let people in without a host", async () => {
  const calls = google(200, { meetingUri: "https://meet.google.com/abc-mnop-xyz" });
  assert.equal(await createMeeting("token"), "https://meet.google.com/abc-mnop-xyz");
  assert.equal(JSON.parse(String(calls[0].init.body)).config.accessType, "OPEN");
});

test("a Google error or an empty answer is an error, never a blank link", async () => {
  google(403, { error: "off" });
  await assert.rejects(createMeeting("token"), /403/);
  google(200, {});
  await assert.rejects(createMeeting("token"), /no link/);
});

test("connecting fails when the Meet permission was unticked", async () => {
  const id_token = `x.${Buffer.from('{"email":"org@example.org"}').toString("base64url")}.x`;
  google(200, { access_token: "a", refresh_token: "r", scope: "openid email", id_token });
  await assert.rejects(redeemCode(app, "code", "https://site.test"), /permission/);
  google(200, { access_token: "a", refresh_token: "r", scope: `openid ${MEET}`, id_token });
  assert.deepEqual(await redeemCode(app, "code", "https://site.test"), { refreshToken: "r", accessToken: "a", email: "org@example.org" });
});
