"use client";
import { useEffect, useState } from "react";
import { dict } from "@/lib/i18n";

export default function ErrorPage() {
  const [t, setT] = useState(dict.vi);
  useEffect(() => { if (document.documentElement.lang === "en") setT(dict.en); }, []);
  return <main className="narrow"><h1>{t.error}</h1><button className="btn" onClick={() => location.reload()}>{t.retry}</button></main>;
}
