# NOVARQ TaskFlow

A secure, responsive task-management workspace built for the ATF AI Challenge. Users can create an account, sign in, organize work into lists, add tasks, mark tasks complete, filter work, and delete tasks or lists.

## Features
- Supabase email/password authentication with persistent sessions.
- Private user-owned lists and tasks.
- Create and delete task lists.
- Create, complete, filter, and delete tasks.
- Progress overview with total, open, completed, and completion-rate statistics.
- Responsive interface for mobile and desktop.
- PostgreSQL row-level security (RLS) on every application table.

## Technology stack
- React 19 + TypeScript
- Vite 7
- Supabase Auth and PostgreSQL
- Supabase JavaScript client v2
- Vercel hosting

## Hosting
The production frontend is deployed on Vercel. **Live URL:** https://novarq-taskflow.vercel.app. The source repository is https://github.com/King-Sweet/NOVARQ-TaskFlow. The current production build was deployed from a snapshot of the GitHub source.

## Database setup
1. Open the Supabase SQL Editor for the project.
2. Run the SQL in `supabase/migrations/202612280001_taskflow_schema.sql`.
3. Confirm that `task_lists` and `tasks` exist in the `public` schema and that RLS is enabled.
4. In Supabase Authentication URL Configuration, set the Site URL to the deployed HTTPS Vercel URL. Add that URL and its auth callback path to the allowed redirect URLs. Do not use localhost as the production Site URL.

## Environment variables
Create a local `.env.local` file (never commit it) with:

```env
VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=YOUR_SUPABASE_PUBLISHABLE_KEY
```

Use the Supabase publishable key only. Never put a Supabase secret or service-role key in browser code or Vercel client-side environment variables.

## Run locally
Requires Node.js 20.19+ or 22.12+.

```bash
npm install
npm run dev
```

Open the local URL printed by Vite. To verify the production build:

```bash
npm run build
npm run preview
```

## Authentication and data security
- Passwords are handled by Supabase Auth; this application does not store passwords.
- RLS policies require `auth.uid() = user_id` for every list and task operation.
- Task inserts and updates also verify that the referenced list belongs to the signed-in user.
- Anonymous access is revoked from application tables.
- The browser uses only the publishable key; authorization is enforced by PostgreSQL policies.

## ATF review test
1. Create a new account using an email address you control.
2. Confirm the email if Supabase email confirmation is enabled, then sign in.
3. Create a list named `ATF Review`.
4. Add one task named `Completed sample task` and mark it complete.
5. Add another task named `Open sample task` and leave it open.
6. Confirm the summary shows one completed and one open task.
7. Sign out and sign in again to confirm persistence.
8. If possible, sign in with a second account and confirm the first account's list and tasks are not visible.

Do not publish test-account passwords in this repository or README.

## Known issues / deployment checklist
- Email delivery and confirmation behavior depend on the Supabase project's Auth email configuration.
- The deployed HTTPS URL must be added to Supabase Auth Site URL and allowed redirect URLs after the first Vercel deployment.
- Live production behavior must be verified after Vercel environment variables are configured and the database migration has been applied.
