import "@fontsource/open-sans/400.css";
import "@fontsource/open-sans/600.css";
import "@fontsource/yeseva-one/400.css";
import "./globals.css";
import type { Metadata, Viewport } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { APP_NAME, ORG } from "@/lib/config";
import { getMe, getText, getUser } from "@/lib/session";
import { setLanguage, signOut } from "./actions";

export const metadata: Metadata = { title: APP_NAME, description: "Quỹ học bổng Đồng Hành", robots: { index: false } };
export const viewport: Viewport = { themeColor: "#1e2436" };

export default async function Layout({ children }: { children: ReactNode }) {
  const { t, locale } = await getText();
  const [user, me] = await Promise.all([getUser(), getMe()]);
  return (
    <html lang={locale}>
      <body>
        <header className="top">
          <div className="strip">
            <div>
              <a href={ORG.site} target="_blank" rel="noopener noreferrer">{t.org}</a>
              <form action={setLanguage}>
                <button className="plain" name="lang" value={locale === "vi" ? "en" : "vi"} lang={locale === "vi" ? "en" : "vi"}>
                  {locale === "vi" ? "English" : "Tiếng Việt"}
                </button>
              </form>
            </div>
          </div>
          <div className="bar">
            <Link className="brand" href={user ? "/home" : "/"}>
              {/* The name beside it already says who this is, so screen readers skip the picture. */}
              <img src="/logo.png" width={52} height={52} alt="" />
              {APP_NAME}
            </Link>
            {user && (
              <nav>
                {me && <Link href="/home">{t.home}</Link>}
                {me?.role === "mentor" && me.status !== "blocked" && <Link href="/hours">{t.myHours}</Link>}
                {me?.is_admin && me.status === "approved" && <Link href="/admin">{t.admin}</Link>}
                {me && <Link href="/account">{t.account}</Link>}
                <form action={signOut}><button className="plain">{t.signOut}</button></form>
              </nav>
            )}
          </div>
        </header>
        {children}
        <footer className="foot">
          <div>
            <span>{t.org}</span>
            <a href={ORG.site} target="_blank" rel="noopener noreferrer">donghanh.net</a>
            <a href={ORG.facebook} target="_blank" rel="noopener noreferrer">Facebook</a>
          </div>
        </footer>
      </body>
    </html>
  );
}
