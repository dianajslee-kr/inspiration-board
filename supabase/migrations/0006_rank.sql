-- Session 5: Rank + Promote. Safe to run more than once.

-- Hard gates: unfair access, bridge advantage (latest row per gate counts).
create table if not exists public.gate_checks (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users on delete cascade,
  item_id    uuid not null references public.items on delete cascade,
  gate       text not null check (gate in ('unfair_access','bridge_advantage')),
  passed     boolean not null,
  note       text,
  origin     text not null default 'user' check (origin in ('user','ai_suggested')),
  checked_at timestamptz not null default now()
);
create index if not exists gate_checks_item on public.gate_checks (item_id, gate, checked_at desc);

-- Scores keep history: one row per scoring. Latest user row per criterion counts.
create table if not exists public.scores (
  id        uuid primary key default gen_random_uuid(),
  user_id   uuid not null default auth.uid() references auth.users on delete cascade,
  item_id   uuid not null references public.items on delete cascade,
  criterion text not null check (criterion in
              ('proven_spend','reachable_buyers','mvp_weekends','low_upkeep','enjoy','seen_it','values_check')),
  value     smallint not null check (value between 1 and 5),
  note      text,
  origin    text not null default 'user' check (origin in ('user','ai_suggested')),
  scored_at timestamptz not null default now()
);
create index if not exists scores_item on public.scores (item_id, criterion, scored_at desc);

-- Editable weights (percent). Missing row = default from the app.
create table if not exists public.rubric_weights (
  user_id   uuid not null default auth.uid() references auth.users on delete cascade,
  criterion text not null,
  weight    numeric not null check (weight >= 0),
  primary key (user_id, criterion)
);

-- Promoted 1-page brief (frozen, dated).
create table if not exists public.promoted_briefs (
  id                  uuid primary key default gen_random_uuid(),
  user_id             uuid not null default auth.uid() references auth.users on delete cascade,
  item_id             uuid not null references public.items on delete cascade,
  problem             text,
  observation         text,
  why_me              text,
  riskiest_assumption text,
  kill_finding        text,
  cheapest_next_step  text,
  score_snapshot      jsonb,
  promoted_at         timestamptz not null default now(),
  notion_page_url     text
);
create index if not exists promoted_briefs_item on public.promoted_briefs (item_id);

alter table public.items add column if not exists not_promoted_at timestamptz;
alter table public.items add column if not exists notion_page_id text;
alter table public.items add column if not exists notion_synced_at timestamptz;

alter table public.gate_checks enable row level security;
alter table public.scores enable row level security;
alter table public.rubric_weights enable row level security;
alter table public.promoted_briefs enable row level security;

drop policy if exists "own gate checks" on public.gate_checks;
drop policy if exists "own scores" on public.scores;
drop policy if exists "own weights" on public.rubric_weights;
drop policy if exists "own briefs" on public.promoted_briefs;
create policy "own gate checks" on public.gate_checks for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own scores" on public.scores for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own weights" on public.rubric_weights for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own briefs" on public.promoted_briefs for all using (user_id = auth.uid()) with check (user_id = auth.uid());
