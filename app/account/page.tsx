import { saveAccount } from "@/app/actions";
import { Submit } from "@/components/submit";
import { Notice, type Query } from "@/components/ui";
import { ZoneSelect } from "@/components/zone-select";
import { getText, requireMe } from "@/lib/session";

export default async function Account({ searchParams }: { searchParams: Query }) {
  const me = await requireMe();
  const { t } = await getText();
  return (
    <main className="narrow">
      <h1>{t.account}</h1>
      <p className="soft">{me.email}</p>
      <Notice q={searchParams} t={t} />
      <form action={saveAccount} className="card stack">
        <div>
          <label htmlFor="name">{t.name}</label>
          <input id="name" name="name" defaultValue={me.full_name} required maxLength={80} />
        </div>
        <div>
          <label htmlFor="zone">{t.zone}</label>
          <ZoneSelect value={me.time_zone} common={t.commonZones} all={t.allZones} />
        </div>
        <Submit className="wide">{t.save}</Submit>
      </form>
    </main>
  );
}
