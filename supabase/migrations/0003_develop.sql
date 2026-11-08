-- Session 3: Develop. Framework answers + Ask me / Challenger / Expander chats.
-- Frameworks themselves live in code: src/agents/develop/frameworks.ts

create table if not exists public.developments (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid() references auth.users on delete cascade,
  item_id       uuid not null references public.items on delete cascade,
  framework_key text not null,
  field_key     text not null,
  content       text not null default '',
  origin        text not null default 'user' check (origin in ('user','ai','ai_edited')),
  confirmed     boolean not null default true,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  unique (item_id, framework_key, field_key)
);

create table if not exists public.develop_messages (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid() references auth.users on delete cascade,
  item_id       uuid not null references public.items on delete cascade,
  thread        text not null check (thread in ('ask','challenger','expander')),
  framework_key text,
  field_key     text,
  role          text not null check (role in ('ai','me')),
  content       text not null,
  created_at    timestamptz not null default now()
);
create index if not exists develop_messages_item on public.develop_messages (item_id, thread, created_at);

alter table public.developments enable row level security;
alter table public.develop_messages enable row level security;

create policy "own developments" on public.developments
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own develop messages" on public.develop_messages
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());
