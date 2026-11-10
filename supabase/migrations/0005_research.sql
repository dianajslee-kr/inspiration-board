-- Session 4: Research agent (Phase A). Briefs + a growing competitors list.
create table if not exists public.enrichments (
  id                     uuid primary key default gen_random_uuid(),
  user_id                uuid not null default auth.uid() references auth.users on delete cascade,
  item_id                uuid not null references public.items on delete cascade,
  status                 text not null default 'queued' check (status in ('queued','running','done','failed')),
  trigger                text not null default 'manual' check (trigger in ('manual','auto_excitement','pasted')),
  created_at             timestamptz not null default now(),
  finished_at            timestamptz,
  queries                jsonb,
  brief                  jsonb,        -- sections, each a list of points with source numbers
  verdict                text check (verdict in ('crowded','proven_beatable','open_space','dead_for_reason')),
  suggested_scores       jsonb,
  sources                jsonb,
  section_ratings        jsonb,        -- Diana's 👍/👎 per section
  previous_enrichment_id uuid references public.enrichments on delete set null,
  ran_with               text,         -- e.g. "Claude Code", "Gemini app (pasted)"
  error                  text
);
create index if not exists enrichments_item on public.enrichments (item_id, created_at desc);

create table if not exists public.competitors (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid() references auth.users on delete cascade,
  enrichment_id uuid not null references public.enrichments on delete cascade,
  item_id       uuid not null references public.items on delete cascade,
  name          text not null,
  url           text,
  markets       text[],
  pricing_model text,
  money_signal  text check (money_signal in ('revenue','funding','traction','failed','unknown')),
  evidence_note text,
  source_url    text,
  source_date   text,
  created_at    timestamptz not null default now()
);
create index if not exists competitors_item on public.competitors (item_id);

alter table public.enrichments enable row level security;
alter table public.competitors enable row level security;
create policy "own enrichments" on public.enrichments
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own competitors" on public.competitors
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());
