# gotham-onboarding

Gotham Knights RFC new-player onboarding app.

- **Players** open the site and enter the class code, their name and their email
  on one screen (or just name and email, from a link with the code in it). Their
  phone remembers them. Tabs: **Home** (a welcome, their card and milestones toward a first match),
  **My to-dos** (the checklist) and **Who's who** (the board).
- **Leaders** go to the site address with `#leaders` on the end (or tap
  "Leader sign-in") and enter their **@gkrfc.com** email. They see the class
  tracker, who needs a nudge, a CSV download and a to-do editor.

> **MVP note:** leader sign-in trusts any email ending in `@gkrfc.com`. Nothing
> checks that the person owns that address, so anyone who guesses the domain can
> see player names and emails and edit the to-do list. Before wider use, add a
> real check: a leader code, an emailed sign-in link, or Google sign-in.

## What's where

| Path | What it is |
|---|---|
| `public/` | The web page (`index.html`) and the crest. Vercel serves this folder as the website. |
| `api/` | Server code. Each file becomes an address, e.g. `api/tick.js` → `/api/tick`. |
| `api/leader/` | Leader-only server code. Every call checks for an @gkrfc.com email. |
| `lib/` | Code shared by the `api/` files (database connection, class code and leader checks). |
| `db/schema.sql` | Creates the database tables and loads the starting to-do list. |
| `test/` | Automated tests (`npm test`). They use a stand-in database, not Neon. |

## Settings (environment variables) in Vercel

| Name | What to put | Who sets it |
|---|---|---|
| `DATABASE_URL` | Neon connection string | Added automatically when you connect Neon |
| `CLASS_CODE` | The code you give new players, e.g. `KNIGHTS27` (capitals don't matter) | You |

**Sign-up link:** share the site address with the code on the end, e.g.
`https://your-site.vercel.app/?code=KNIGHTS27`, in the class WhatsApp. The code
fills itself in, so new players only type their name and email.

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
4. **Add settings.** Vercel project → Settings → Environment Variables → add
   `CLASS_CODE`.
5. **Redeploy** (Deployments → ⋯ → Redeploy) so the new settings take effect.

## Updating the to-do list later

`db/schema.sql` only adds to-dos that don't exist yet, so changes to existing
to-dos come as small files in `db/updates/`. After merging one, open Neon's SQL
Editor, paste the file and click Run. Ticks are kept, and running it twice is
harmless. (Leaders can also make most of these changes by hand in the to-do editor.)

## Running the tests

```bash
npm install
npm test
```
