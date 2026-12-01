# SwapShelf on Supabase

This folder is the shared backend: tables, row-level security, guard triggers and seed data.
Without it the site still runs, but each browser keeps its own shelf.

## Set up (about 15 minutes)

1. **Create a project** at https://supabase.com/dashboard (name it `swapshelf`; Mumbai, `ap-south-1`,
   is closest to Chennai).
2. **Run the schema.** In the SQL editor, run these in order:
   - `migrations/20261201000000_swapshelf_schema.sql`
   - `migrations/20261201000100_swapshelf_storage.sql`
   - `migrations/20261201000200_team_emails.sql`
   - `team.sql` (your team's Google emails become admins automatically)
   - `seed.sql` (optional sample stock)
3. **Make an admin code.** Pick a long random code, then run this once (replace `YOUR-CODE`):
   ```sql
   insert into public.app_secrets (key, value) values
     ('admin_bootstrap', extensions.crypt('YOUR-CODE', extensions.gen_salt('bf'))),
     ('admin_claims_left', '5');
   ```
   Team members sign in on the site, open **Team console**, and enter the code. Five claims, then
   it stops working. After that, admins can promote others from the People tab.
4. **Point the site at the project.** Copy the project URL and the publishable (anon) key from
   Project Settings, API into `js/config.js`. Never use the `service_role` key there.
5. **Auth settings** (Authentication in the dashboard):
   - URL Configuration: set the Site URL to where the site is hosted, and add the same URL
     under Redirect URLs.
   - Providers, Email: switch **Confirm email** off if you don't have custom SMTP set up. The
     built-in mailer only sends a few emails an hour, which a booth day would exceed.
6. **Google sign-in** (optional but recommended):
   1. In Google Cloud Console, create an OAuth client (type: Web application).
   2. Add `https://<your-project-ref>.supabase.co/auth/v1/callback` as an authorised redirect URI.
   3. In Supabase, Authentication, Providers, Google: paste the client ID and secret, and enable it.
   4. In the console's **Setup** tab, set the school's email domain (for example `school.edu`).
      A Google account on that domain is then verified automatically. Anyone else is verified
      by an admin checking their admission ID.
7. **Host the site** (Netlify, Vercel or GitHub Pages) at the URL you set in step 5. Google
   sign-in needs a real https address; it will not work from a file on disk.

## How it is protected

- Browsing and the survey work without an account. Everything else needs a signed-in, verified
  account.
- Users can only read their own account. Only admins see everyone's, including UPI IDs.
- Listing changes go through a guard trigger. A seller can edit their own price and note. A
  buyer can reserve, cancel, and report an issue inside the 48-hour window. Handover, payouts,
  featured boosts and dispute outcomes are admin-only.
- A new account is always created as `pending`. Only an admin, or a Google-verified school email,
  can make it `verified`.
- Listing is rate-limited: one new listing per cooldown window (default 60 seconds) and a daily cap (default 20), set in `settings.public`. Admins, the SQL editor and SwapShelf's own stock are exempt.
- Photos upload to a public bucket, and each user can only write inside their own folder.

## Tests

`tests/rls.sql` checks 60 rules against a scratch Postgres (no Supabase needed):

```bash
PGHOST=/tmp PGPORT=5544 PGUSER=postgres sh supabase/tests/run-local.sh
```

Every line should print `PASS`.

## Before real money or real children's data

This is a school pilot. Before a wider launch: use custom SMTP for auth email, review the
Supabase security advisors, add a privacy notice (the site stores children's names and school
details), and move payments to a proper provider instead of UPI at the booth.
