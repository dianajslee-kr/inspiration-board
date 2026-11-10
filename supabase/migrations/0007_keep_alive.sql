-- Session 6: keep it alive. Safe to run more than once.

-- AI-suggested links: a reason, and "dismissed" so the AI never suggests the same pair again.
alter table public.links add column if not exists reason text;
alter table public.links add column if not exists dismissed boolean not null default false;
create unique index if not exists links_pair_label on public.links (from_item_id, to_item_id, label);

-- Weekly review: when you last went through it.
create table if not exists public.reviews (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users on delete cascade,
  reviewed_at timestamptz not null default now(),
  summary     jsonb
);
alter table public.reviews enable row level security;
drop policy if exists "own reviews" on public.reviews;
create policy "own reviews" on public.reviews for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Imports: remember where an item came from (e.g. "instagram_export"), to skip duplicates.
alter table public.items add column if not exists imported_from text;
