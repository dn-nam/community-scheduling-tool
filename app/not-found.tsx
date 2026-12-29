import Link from "next/link";
import { getText } from "@/lib/session";

export default async function NotFound() {
  const { t } = await getText();
  return <main className="narrow"><h1>{t.missing}</h1><Link className="btn" href="/home">{t.home}</Link></main>;
}
