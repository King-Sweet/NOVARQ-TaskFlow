# NOVARQ TaskFlow

A secure, responsive task-management workspace built for the ATF AI Challenge. Users can create an account, sign in, organize work into lists, add tasks, mark tasks complete, filter work, and delete tasks or lists.

## Features
- Supabase email/password authentication with persistent sessions.
- Private user-owned lists and tasks.
- Create, rename, and delete task lists, with a confirmation before list deletion.
- Create, edit, complete, reopen, filter, and delete tasks.
- Progress overview with total, open, completed, and completion-rate statistics.
- Responsive interface for mobile and desktop.
- PostgreSQL row-level security (RLS) on every application table.

## Technology stack
- React 19 + TypeScript
- Vite 7
- Supabase Auth and PostgreSQL
- Supabase JavaScript client v2
- Vercel hosting

## Live application and source
- **Live application:** https://novarq-taskflow.vercel.app
- **GitHub repository:** https://github.com/King-Sweet/NOVARQ-TaskFlow
- **Hosting:** Vercel
- **Database and authentication:** Supabase

The production deployment is marked READY in Vercel. The production URL and account flows have been tested manually.

## Database setup
1. Open the Supabase SQL Editor for your project.
2. Run the SQL in `supabase/migrations/202612280001_taskflow_schema.sql`.
3. Confirm that `task_lists` and `tasks` exist in the `public` schema and that RLS is enabled.
4. In Supabase Authentication URL Configuration, set the Site URL to the deployed HTTPS Vercel URL and add the production URL to the allowed redirect URLs.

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
- RLS policies restrict list and task access to the authenticated user's `auth.uid()`.
- Task inserts and updates also verify that the referenced list belongs to the signed-in user.
- Anonymous access is revoked from application tables.
- The browser uses only the publishable key; authorization is enforced by PostgreSQL policies.

## Manual verification completed
- Account sign-up, sign-in, sign-out, and sign-in again.
- Task creation, editing, completion, reopening, and task statistics.
- List creation, renaming, and confirmed deletion.
- Task persistence after refreshing the application.
- Separate dashboards for two different accounts.
- Cross-account privacy check: a task created in the second account did not appear in the original account.

## Known issues and operational notes
- Email confirmation and delivery behavior depend on the Supabase project's Auth email configuration.
- The account menu currently uses an arrow control for sign-out; a clearly labeled Sign Out action and account settings would improve usability.
- Supabase's security advisor previously reported that leaked-password protection is disabled. This optional Auth protection has not been confirmed enabled.
- Automated end-to-end testing and a fresh local production build have not been independently verified in this submission session.

## ATF review test account
Create or use a dedicated test account. Add at least one completed task and one open task, and provide the test credentials privately through the ATF submission process if requested. **Never publish test-account passwords in this repository or README.**
