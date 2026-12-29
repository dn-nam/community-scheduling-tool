import { redirect } from "next/navigation";
import { createProfile } from "@/app/actions";
import { Submit } from "@/components/submit";
import { Notice, type Query } from "@/components/ui";
import { ZoneSelect } from "@/components/zone-select";
import { ADMIN_EMAILS } from "@/lib/config";
import { getMe, getText, getUser } from "@/lib/session";
import { db, must } from "@/lib/supabase";

export default async function Welcome({ searchParams }: { searchParams: Query }) {
  const user = await getUser();
  if (!user) redirect("/");
  if (await getMe()) redirect("/home");
  const { t } = await getText();
  const invited = await must(db().from("preapproved").select("role").eq("email", user.email).maybeSingle());
  const askRole = !invited && !ADMIN_EMAILS.includes(user.email);
  return (
    <main className="narrow">
      <h1>{t.welcome}</h1>
      <Notice q={searchParams} t={t} />
      <form action={createProfile} className="card stack">
        {askRole && (
          <fieldset>
            <legend>{t.iAm}</legend>
            <div className="choices">
              <label className="choice"><input type="radio" name="role" value="student" required /><span>{t.student}</span></label>
              <label className="choice"><input type="radio" name="role" value="mentor" required /><span>{t.mentor}</span></label>
            </div>
          </fieldset>
        )}
        <div>
          <label htmlFor="name">{t.name}</label>
          <input id="name" name="name" autoComplete="name" required maxLength={80} />
        </div>
        {askRole && (
          <div>
            <label htmlFor="about">{t.about}</label>
            <p className="hint if-student">{t.aboutStudent}</p>
            <p className="hint if-mentor">{t.aboutMentor}</p>
            <input id="about" name="about" required maxLength={120} />
          </div>
        )}
        <div>
          <label htmlFor="zone">{t.zone}</label>
          <p className="hint">{t.zoneHint}</p>
          <ZoneSelect common={t.commonZones} all={t.allZones} />
        </div>
        <Submit className="wide">{t.next}</Submit>
      </form>
    </main>
  );
}
