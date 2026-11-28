# Set up Google sign-in and cloud journal storage

The app can use Supabase Auth with Google OAuth and stores each person's dreams and quick notes in a private Supabase row. Without the configuration below, the app continues to work with browser-only local storage; browser storage is not a backup and does not sync across devices.

## 1. Create/configure Supabase

1. Create a Supabase project.
2. In **Authentication → Providers → Google**, enable Google and enter the Google OAuth client ID and client secret from Google Cloud Console. Configure the authorized redirect URI shown by Supabase in Google Cloud.
3. In **Authentication → URL Configuration**, add the deployed site URL (for example `https://erinono.github.io/DreamJournal/`) to the allowed redirect URLs. Also add your local development URL if needed.
4. Open **SQL Editor** and run [`supabase/schema.sql`](supabase/schema.sql). The table has row-level security so a signed-in user can access only their own journal.
5. Copy the Supabase project URL and the **publishable key** (or legacy `anon` key). Never put a `service_role` or secret key in browser code.

## 2. Configure the app

In `app.js`, replace `SUPABASE_URL` and `SUPABASE_ANON_KEY` with your project URL and publishable/anon key. These are public client settings; data protection comes from Supabase Auth and the row-level security policies in the SQL file.

After the site is redeployed, visitors can use **Continue with Google**. A signed-in user can also use **Link Google account** to attach Google to an existing Supabase account. On first sign-in, existing browser-local entries on that device are imported if that account has no cloud journal yet.

## Important data note

Cloud data belongs to the authenticated Supabase account. Keep Supabase project backups enabled for durable backups; authentication and cloud storage do not protect against a user deleting their own entries or project-level data loss. Existing local entries on other browsers/devices are not automatically transferred.
