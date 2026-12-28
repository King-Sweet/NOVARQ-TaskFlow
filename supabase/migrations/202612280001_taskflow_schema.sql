-- NOVARQ TaskFlow: user-owned lists and tasks with strict row-level security.
create extension if not exists pgcrypto with schema extensions;

create table if not exists public.task_lists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 80),
  created_at timestamptz not null default now()
);

create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  list_id uuid not null references public.task_lists(id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title text not null check (char_length(trim(title)) between 1 and 240),
  description text,
  is_completed boolean not null default false,
  due_date date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists task_lists_user_created_idx on public.task_lists(user_id, created_at);
create index if not exists tasks_user_list_created_idx on public.tasks(user_id, list_id, created_at desc);

alter table public.task_lists enable row level security;
alter table public.tasks enable row level security;

drop policy if exists "Users can read their own lists" on public.task_lists;
create policy "Users can read their own lists" on public.task_lists for select to authenticated using (auth.uid() = user_id);
drop policy if exists "Users can create their own lists" on public.task_lists;
create policy "Users can create their own lists" on public.task_lists for insert to authenticated with check (auth.uid() = user_id);
drop policy if exists "Users can update their own lists" on public.task_lists;
create policy "Users can update their own lists" on public.task_lists for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "Users can delete their own lists" on public.task_lists;
create policy "Users can delete their own lists" on public.task_lists for delete to authenticated using (auth.uid() = user_id);

drop policy if exists "Users can read their own tasks" on public.tasks;
create policy "Users can read their own tasks" on public.tasks for select to authenticated using (auth.uid() = user_id);
drop policy if exists "Users can create their own tasks" on public.tasks;
create policy "Users can create their own tasks" on public.tasks for insert to authenticated with check (
  auth.uid() = user_id and exists (select 1 from public.task_lists l where l.id = list_id and l.user_id = auth.uid())
);
drop policy if exists "Users can update their own tasks" on public.tasks;
create policy "Users can update their own tasks" on public.tasks for update to authenticated using (auth.uid() = user_id) with check (
  auth.uid() = user_id and exists (select 1 from public.task_lists l where l.id = list_id and l.user_id = auth.uid())
);
drop policy if exists "Users can delete their own tasks" on public.tasks;
create policy "Users can delete their own tasks" on public.tasks for delete to authenticated using (auth.uid() = user_id);

grant usage on schema public to authenticated;
grant select, insert, update, delete on public.task_lists to authenticated;
grant select, insert, update, delete on public.tasks to authenticated;
revoke all on public.task_lists from anon;
revoke all on public.tasks from anon;