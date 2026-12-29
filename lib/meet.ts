// Talks to Google. Knows nothing about our database, so it can be tested on its own.

export type GoogleApp = { id: string; secret: string };

const MEET_SCOPE = "https://www.googleapis.com/auth/meetings.space.created";
const TOKEN_URL = "https://oauth2.googleapis.com/token";
const wait = () => AbortSignal.timeout(8000);

/** Where the coordinator goes to let the site create meetings. */
export const consentUrl = (app: GoogleApp, redirectTo: string, state: string) =>
  "https://accounts.google.com/o/oauth2/v2/auth?" +
  new URLSearchParams({
    client_id: app.id, redirect_uri: redirectTo, response_type: "code", state,
    scope: `openid email ${MEET_SCOPE}`,
    // Both are needed for Google to return a refresh token every time, not only the first.
    access_type: "offline", prompt: "consent select_account",
  });

async function token(app: GoogleApp, fields: Record<string, string>) {
  const res = await fetch(TOKEN_URL, {
    method: "POST", signal: wait(),
    body: new URLSearchParams({ client_id: app.id, client_secret: app.secret, ...fields }),
  });
  if (!res.ok) throw new Error(`Google sign-in ${res.status}: ${await res.text()}`);
  return (await res.json()) as { access_token: string; refresh_token?: string; scope?: string; id_token?: string };
}

/** Swaps the code Google sent back for a lasting permission. */
export async function redeemCode(app: GoogleApp, code: string, redirectTo: string) {
  const r = await token(app, { grant_type: "authorization_code", code, redirect_uri: redirectTo });
  // People can untick a permission on Google's page and still press Continue.
  if (!r.refresh_token || !r.scope?.split(" ").includes(MEET_SCOPE)) throw new Error("Google Meet permission was not given");
  // Came straight from Google over HTTPS, so the signature does not need checking.
  const claims = JSON.parse(Buffer.from(r.id_token?.split(".")[1] ?? "", "base64url").toString() || "{}");
  return { refreshToken: r.refresh_token, accessToken: r.access_token, email: String(claims.email ?? "") };
}

export const freshAccess = async (app: GoogleApp, refreshToken: string) =>
  (await token(app, { grant_type: "refresh_token", refresh_token: refreshToken })).access_token;

/** Makes a new meeting and returns its link. */
export async function createMeeting(accessToken: string): Promise<string> {
  const res = await fetch("https://meet.googleapis.com/v2/spaces", {
    method: "POST", signal: wait(),
    headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
    // The organization's account owns the meeting but never attends, so nobody would be there
    // to let people in. OPEN lets anyone holding the link join without asking.
    body: JSON.stringify({ config: { accessType: "OPEN", moderation: "OFF" } }),
  });
  if (!res.ok) throw new Error(`Google Meet ${res.status}: ${await res.text()}`);
  const { meetingUri } = (await res.json()) as { meetingUri?: string };
  if (!meetingUri?.startsWith("https://")) throw new Error("Google Meet returned no link");
  return meetingUri;
}

export const revoke = (refreshToken: string) =>
  fetch("https://oauth2.googleapis.com/revoke", { method: "POST", signal: wait(), body: new URLSearchParams({ token: refreshToken }) });
