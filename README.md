# gotham-onboarding

Gotham Knights RFC new-player onboarding app.

- **Players** open the site, enter the class code, then their name and email.
  Their phone remembers them. They tick off to-dos on their road to a first match.
- **Leaders** go to the site address with `#leaders` on the end (or tap
  "Leader sign-in") and sign in with their **@gkrfc.com** Google account. They see
  the class tracker, who needs a nudge, a CSV download and a to-do editor.

## What's where

| Path | What it is |
|---|---|
| `public/` | The web page (`index.html`) and the crest. Vercel serves this folder as the website. |
| `api/` | Server code. Each file becomes an address, e.g. `api/tick.js` → `/api/tick`. |
| `api/leader/` | Leader-only server code. Every call checks the Google sign-in. |
| `lib/` | Code shared by the `api/` files (database connection, sign-in checks). |
| `db/schema.sql` | Creates the database tables and loads the starting to-do list. |
| `test/` | Automated tests (`npm test`). They use a stand-in database, not Neon. |

## Settings (environment variables) in Vercel

| Name | What to put | Who sets it |
|---|---|---|
| `DATABASE_URL` | Neon connection string | Added automatically when you connect Neon |
| `CLASS_CODE` | The code you give new players, e.g. `KNIGHTS27` (capitals don't matter) | You |
| `GOOGLE_CLIENT_ID` | Ends in `.apps.googleusercontent.com` | You, from Google Cloud Console |

Change `CLASS_CODE` each season: players on the old code are asked to sign up again
(with the same email, their ticks are still there).

## One-time setup

1. **Import into Vercel.** vercel.com → Add New → Project → import
   `gotham-onboarding` from GitHub. Leave Framework Preset as **Other** and the
   build settings empty. Deploy.
2. **Add the database.** In the project: Storage → Create Database → **Neon** →
   connect it to this project (all environments). This adds `DATABASE_URL`.
3. **Create the tables.** From the Storage tab, open the database in Neon →
   SQL Editor → paste all of `db/schema.sql` → Run.
4. **Google client ID.** console.cloud.google.com → create or pick a project →
   APIs & Services → OAuth consent screen: choose **Internal** (only gkrfc.com
   accounts) → Credentials → Create credentials → OAuth client ID → Web
   application. Under **Authorized JavaScript origins** add your site, e.g.
   `https://gotham-onboarding.vercel.app` (no slash at the end). Copy the client ID.
5. **Add settings.** Vercel project → Settings → Environment Variables → add
   `CLASS_CODE` and `GOOGLE_CLIENT_ID`.
6. **Redeploy** (Deployments → ⋯ → Redeploy) so the new settings take effect.

Google sign-in only works on addresses listed in step 4. Vercel preview
addresses change with each push, so test leader sign-in on the main address,
or add a preview address to the list temporarily.

## Running the tests

```bash
npm install
npm test
```
