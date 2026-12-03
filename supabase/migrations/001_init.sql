-- Atrium Team Dashboard — Supabase Schema & Realtime Setup
-- Run this in Supabase SQL Editor (https://supabase.com/dashboard/project/_/sql/new)

create table if not exists public.projects (
  id text primary key,
  name text not null,
  description text not null default '',
  color text not null default '#6355E8',
  created_at timestamptz not null default now()
);

create table if not exists public.tasks (
  id text primary key,
  title text not null,
  description text not null default '',
  project_id text not null references public.projects(id) on delete cascade,
  assignee_id text not null check (assignee_id in ('olya', 'alina', 'vitya')),
  priority text not null default 'medium' check (priority in ('urgent', 'high', 'medium', 'low')),
  status text not null default 'todo' check (status in ('todo', 'in_progress', 'review', 'done')),
  due_date text not null,
  due_time text,
  created_at timestamptz not null default now(),
  completed_at timestamptz,
  duration_hours numeric,
  subtasks jsonb not null default '[]'::jsonb,
  source text not null default 'web'
);

create table if not exists public.team_telegram_links (
  member_id text primary key check (member_id in ('lead', 'olya', 'alina', 'vitya')),
  chat_id bigint not null,
  username text,
  first_name text,
  updated_at timestamptz not null default now()
);

create table if not exists public.notifications (
  id text primary key,
  title text not null,
  subtitle text not null default '',
  category text not null default 'info' check (category in ('urgent', 'review', 'info')),
  urgent_tag boolean not null default false,
  unread boolean not null default true,
  avatar_key text not null default 'check',
  linked_task_id text,
  created_at timestamptz not null default now()
);

-- Enable Row Level Security with open team-workspace access
-- (You can later tighten this with Supabase Auth when adding individual logins)
alter table public.projects enable row level security;
alter table public.tasks enable row level security;
alter table public.team_telegram_links enable row level security;
alter table public.notifications enable row level security;

drop policy if exists "Allow team read/write projects" on public.projects;
create policy "Allow team read/write projects" on public.projects
  for all using (true) with check (true);

drop policy if exists "Allow team read/write tasks" on public.tasks;
create policy "Allow team read/write tasks" on public.tasks
  for all using (true) with check (true);

drop policy if exists "Allow team read/write notifications" on public.notifications;
create policy "Allow team read/write notifications" on public.notifications
  for all using (true) with check (true);

-- team_telegram_links is accessed by Edge Function via service_role key
-- plus read-only status check for UI (which members connected Telegram)
drop policy if exists "Allow read telegram links status" on public.team_telegram_links;
create policy "Allow read telegram links status" on public.team_telegram_links
  for select using (true);

-- Enable Realtime broadcasts
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'projects'
  ) then
    alter publication supabase_realtime add table public.projects;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'tasks'
  ) then
    alter publication supabase_realtime add table public.tasks;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'notifications'
  ) then
    alter publication supabase_realtime add table public.notifications;
  end if;
end $$;

-- Grant schema & table privileges for Supabase roles
grant usage on schema public to anon, authenticated, service_role;
grant all privileges on all tables in schema public to anon, authenticated, service_role;
grant all privileges on all sequences in schema public to anon, authenticated, service_role;
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;

-- Seed starter projects if empty
insert into public.projects (id, name, description, color)
values
  ('proj-web', 'Запуск сайта', 'Лендинг, интеграция форм, аналитика и релиз на прод', '#6355E8'),
  ('proj-content', 'Контент и запуск', 'Посты, презентации для клиентов и рекламные креативы', '#10B981'),
  ('proj-crm', 'Автоматизация CRM', 'Воронка лидов, шаблоны ответов и отчётность команды', '#F59E0B')
on conflict (id) do nothing;
