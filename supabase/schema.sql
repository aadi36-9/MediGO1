-- Run once in Supabase: SQL Editor > New query > paste > Run.
create table if not exists kv (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz default now()
);
alter table kv enable row level security;
-- DEMO ONLY: anyone with the anon key can read/write. Replace with auth + write tokens before real use.
drop policy if exists "demo open" on kv;
create policy "demo open" on kv for all using (true) with check (true);
