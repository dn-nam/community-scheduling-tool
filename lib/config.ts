// The settings an organization is most likely to change.

export const APP_NAME = process.env.APP_NAME || "Đồng Hành Mentorship";

/** The organization behind the site, linked in the header and footer. Its name is in lib/i18n.ts. */
export const ORG = { site: "https://donghanh.net", facebook: "https://www.facebook.com/DongHanh" };

/** How many upcoming sessions one student may hold at a time. */
export const STUDENT_LIMIT = 2;
/** Students must book at least this many hours ahead. */
export const NOTICE_HOURS = 24;
/** How many days ahead students can see. */
export const HORIZON_DAYS = 28;

export const VIETNAM = "Asia/Ho_Chi_Minh";

/** People who are always coordinators. Set in Vercel as ADMIN_EMAILS, separated by commas. */
export const ADMIN_EMAILS = (process.env.ADMIN_EMAILS || "")
  .toLowerCase()
  .split(",")
  .map((e) => e.trim())
  .filter(Boolean);

export const SITE_URL = (
  process.env.SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : "http://localhost:3000")
).replace(/\/$/, "");

export const GOOGLE_LOGIN = process.env.GOOGLE_LOGIN === "true";

/** Set both to let a coordinator connect the Google account that creates meeting links. */
export const GOOGLE_APP =
  process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET
    ? { id: process.env.GOOGLE_CLIENT_ID, secret: process.env.GOOGLE_CLIENT_SECRET }
    : null;
