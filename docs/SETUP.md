# Đồng Hành Mentorship: setup guide

Allow about an hour, plus waiting time for the domain. No coding is needed. Button names may change slightly over time.

**Create every account with an email Đồng Hành owns**, not a volunteer's personal one, and keep the passwords somewhere shared and safe.

You need: [Supabase](https://supabase.com), [Resend](https://resend.com), [GitHub](https://github.com), [Vercel](https://vercel.com), and a domain name (for example `example.org`).

> **Before you start:** Vercel's free plan is for personal, non-commercial use. Ask Vercel whether Đồng Hành qualifies.

## 1. Database (Supabase)

1. Create a project. Choose the **Singapore** region.
2. Open **SQL Editor**, paste all of `supabase/schema.sql`, and press **Run**. Do this once only.
3. In **Project Settings > API Keys**, copy the **publishable key** and the **secret key**. Also copy the project URL (`https://….supabase.co`).

The secret key opens the whole database. Never email it or put it in a chat.

## 2. Email (Resend)

1. Under **Domains**, add your domain, then add the DNS records it shows at the company where you bought the domain. Wait for **Verified**.
2. Under **API Keys**, create a key and copy it.
3. In Supabase, open **Authentication > Emails > SMTP Settings**, turn on custom SMTP and enter:
   - Sender email: `no-reply@your-domain`, sender name: `Đồng Hành Mentorship`
   - Host `smtp.resend.com`, port `465`, username `resend`, password: the Resend API key
4. In **Authentication > Emails**, edit **both** the **Magic link or OTP** and **Confirm sign up** templates. Replace the body with this, so people get a code and not a link:

   ```html
   <p>Mã đăng nhập của bạn / Your sign-in code:</p>
   <h1>{{ .Token }}</h1>
   <p>Quỹ học bổng Đồng Hành</p>
   ```

5. Supabase allows 30 sign-in emails an hour at first. Raise this in **Authentication > Rate Limits** before a launch day. Resend's free plan sends at most 100 emails a day in total, so invite people in groups.

## 3. Website (GitHub and Vercel)

1. On GitHub, create a **private** repository and upload this folder's files. Do not upload `node_modules` or `.env.local`.
2. On Vercel, choose **Add New > Project** and import the repository.
3. Before pressing Deploy, add these **Environment Variables**:

| Name | Value |
| --- | --- |
| `SUPABASE_URL` | Project URL from step 1 |
| `SUPABASE_PUBLISHABLE_KEY` | Publishable key |
| `SUPABASE_SECRET_KEY` | Secret key |
| `ADMIN_EMAILS` | Coordinators' emails, separated by commas |
| `COORDINATOR_EMAIL` | One email that receives replies and notices |
| `RESEND_API_KEY` | Resend key |
| `EMAIL_FROM` | `no-reply@your-domain` |
| `CRON_SECRET` | Any random text of 30 or more letters and numbers |
| `APP_NAME` | The name shown on the site and in emails. Optional: without it, `Đồng Hành Mentorship` |
| `SITE_URL` | `https://mentor.your-domain`, only if you add your own address under **Settings > Domains** |

4. Press **Deploy**. If you change a variable later, redeploy for it to take effect.
5. In Supabase, open **Authentication > URL Configuration** and set **Site URL** to your website address.

## 4. Google sign-in (optional)

1. In [Google Cloud Console](https://console.cloud.google.com), create an OAuth client of type **Web application**. Set the redirect address to `https://YOUR-PROJECT.supabase.co/auth/v1/callback`.
2. In Supabase, open **Authentication > Sign In / Providers > Google** and paste the client ID and secret.
3. In **URL Configuration > Redirect URLs**, add `https://your-website/auth/callback`.
4. In Vercel, set `GOOGLE_LOGIN` to `true` and redeploy.

## 5. Google Meet links (optional)

Each session gets its own Google Meet link, so mentors don't need one. Without this step, every mentor pastes their own link.

1. In [Google Cloud Console](https://console.cloud.google.com), open **APIs & Services > Library**, find **Google Meet REST API** and press **Enable**.
2. Set up the **OAuth consent screen** if asked, with the app name `Đồng Hành Mentorship`. With Google Workspace, choose **Internal**. Otherwise choose **External**, then press **Publish app**. If you leave it in "Testing", Google disconnects the site every 7 days.
3. Create an OAuth client of type **Web application**, or reuse the one from step 4. Add the redirect address `https://your-website/admin/google`. It must match your website address exactly.
4. In Vercel, add `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`, then redeploy.
5. On the site, open **Coordinate > Google Meet links** and press **Connect Google**. Choose an account Đồng Hành owns, not a volunteer's. Google may warn that the app isn't verified: this is your own app, so choose **Advanced** and continue.

Anyone with a session's link can join it, so people should not share links.

## 6. Try it before inviting anyone

Use three email addresses you own.

- [ ] Sign in with a coordinator email. You should see the **Coordinate** page.
- [ ] Sign up as a mentor, then approve that person. Add hours, and a meeting link if you skipped step 5.
- [ ] Paste a student email under **Approve by email in advance**, sign in with it, and book.
- [ ] Both people receive an email showing the right time for where they live.
- [ ] Open the meeting link as both people, on two devices **not** signed in to Đồng Hành's Google account. Both get in without waiting for approval.
- [ ] Cancel the session. Both receive an email.
- [ ] The next morning, check in Vercel under **Logs** that `/api/daily` ran.

## Looking after it

- **Weekly:** approve people who are waiting. You get an email each morning if there are any.
- **Monthly:** on the Coordinate page, download the **Full backup** and store it safely. It contains personal details. The free plan makes no backups, and restoring one needs a developer.
- **If the site stops working:** open Supabase first. Free projects are paused after about a week with little activity. The daily job helps but does not guarantee against it. Press **Restore**.
- **If you get an email that Google needs to be connected again:** open the Coordinate page and press **Connect again**. Bookings still work in the meantime.
- **If someone signed up in the wrong role:** decline them, open **Manage**, delete the account, and ask them to sign up again.
- **If someone asks you to delete their data:** pause the account, then delete it.

![Coordinate page](images/coordinator.png)
