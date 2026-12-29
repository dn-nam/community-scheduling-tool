import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { Submit } from "@/components/submit";
import { Notice, type Query } from "@/components/ui";
import { GOOGLE_LOGIN } from "@/lib/config";
import { getText, getUser } from "@/lib/session";
import { checkCode, googleSignIn, otherEmail, sendCode } from "./actions";

export default async function Start({ searchParams }: { searchParams: Query }) {
  if (await getUser()) redirect("/home");
  const { t } = await getText();
  const email = (await cookies()).get("pending_email")?.value;
  return (
    <main className="narrow">
      <h1>{t.tagline}</h1>
      <p className="soft">{t.intro}</p>
      <Notice q={searchParams} t={t} />
      <div className="card">
        {email ? (
          <>
            <p>{t.codeSent} <strong>{email}</strong></p>
            <form action={checkCode} className="stack">
              <div>
                <label htmlFor="code">{t.code}</label>
                <input id="code" name="code" className="code" inputMode="numeric" autoComplete="one-time-code" required maxLength={10} autoFocus />
              </div>
              <Submit className="wide">{t.enter}</Submit>
            </form>
            <p className="hint" style={{ marginTop: "1rem" }}>{t.codeHint}</p>
            <form action={otherEmail}><button className="plain">{t.otherEmail}</button></form>
          </>
        ) : (
          <>
            {GOOGLE_LOGIN && (
              <>
                <form action={googleSignIn}><Submit className="wide">{t.google}</Submit></form>
                <p className="or">{t.or}</p>
              </>
            )}
            <form action={sendCode} className="stack">
              <div>
                <label htmlFor="email">{t.email}</label>
                <input id="email" name="email" type="email" autoComplete="email" required />
              </div>
              <Submit className={GOOGLE_LOGIN ? "wide ghost" : "wide"}>{t.sendCode}</Submit>
            </form>
          </>
        )}
      </div>
    </main>
  );
}
