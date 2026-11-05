-- ============================================================
-- Inspiration Board — Phase 1 database setup (0001_init)
-- Run once in Supabase → SQL Editor → New query → Run.
-- Creates the core tables from docs/PRD.md, locks every row to its
-- owner (Row Level Security), seeds the Type / Lens / Signal tags in
-- English + Korean, and creates a private image bucket.
-- Later phases add more tables in 0002_*, 0003_* … files.
-- ============================================================

-- ---------- helper: keep updated_at fresh ----------
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

-- ---------- items: every capture ----------
create table public.items (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null default auth.uid() references auth.users on delete cascade,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),

  raw_content     text,
  source_url      text,
  source_type     text not null default 'note'
                  check (source_type in ('note','journal','social','article','image','my_idea','other')),
  source_platform text
                  check (source_platform in ('instagram','threads','kakaotalk','line','notion','email','web','other')),
  preview         jsonb,            -- best-effort link preview {title, description, image, author}

  title           text,             -- AI
  summary         text,             -- AI
  language        text check (language in ('ko','en','mixed')),

  stage           text not null default 'raw'
                  check (stage in ('raw','enriched','developing','ranked','promoted','archived')),
  ai_status       text not null default 'pending'
                  check (ai_status in ('pending','done','failed')),
  ai_error        text,

  parent_id       uuid references public.items on delete set null,   -- merges

  why_question    text,
  why_answer      text,             -- Diana's words, never edited by AI
  why_answered_at timestamptz,

  canvas_x        real,
  canvas_y        real,
  width           real,
  height          real,
  pinned_by_user  boolean not null default false,

  conviction_excitement smallint check (conviction_excitement between 1 and 5),
  conviction_worth_it   text check (conviction_worth_it in ('yes','not_yet','no')),
  conviction_rated_at   timestamptz,
  not_promoted_reason   text
);
create index items_user_created_idx on public.items (user_id, created_at desc);
create index items_user_stage_idx   on public.items (user_id, stage);
create trigger items_updated_at before update on public.items
  for each row execute function public.set_updated_at();

-- ---------- attachments: screenshots, photos, PDFs ----------
create table public.attachments (
  id                  uuid primary key default gen_random_uuid(),
  item_id             uuid not null references public.items on delete cascade,
  user_id             uuid not null default auth.uid() references auth.users on delete cascade,
  created_at          timestamptz not null default now(),
  storage_path        text not null,          -- path inside the 'captures' bucket
  mime_type           text,
  kind                text not null default 'image' check (kind in ('image','pdf','screenshot')),
  position            smallint not null default 0,   -- order inside a carousel
  extracted_text      text,                   -- AI: text read from the image
  diagram_description text,                   -- AI: boxes, arrows, labels
  image_description   text                    -- AI: one-line description
);
create index attachments_item_idx on public.attachments (item_id, position);

-- ---------- sources: where an item came from ----------
create table public.sources (
  id           uuid primary key default gen_random_uuid(),
  item_id      uuid not null references public.items on delete cascade,
  user_id      uuid not null default auth.uid() references auth.users on delete cascade,
  url          text,
  title        text,
  author       text,
  platform     text,
  published_at timestamptz,
  captured_at  timestamptz not null default now()
);
create index sources_item_idx on public.sources (item_id);

-- ---------- tags: what an item IS ----------
-- user_id NULL = built-in tag shared by everyone (Type, Lens, Signal).
create table public.tags (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid references auth.users on delete cascade,
  created_at timestamptz not null default now(),
  name_en    text not null,
  name_ko    text,
  kind       text not null check (kind in ('type','lens','topic','signal','custom')),
  parent_id  uuid references public.tags on delete cascade,   -- sub-tag → its lens
  is_system  boolean not null default false,
  color      text
);
create unique index tags_unique_name on public.tags
  (coalesce(user_id, '00000000-0000-0000-0000-000000000000'::uuid), kind, lower(name_en),
   coalesce(parent_id, '00000000-0000-0000-0000-000000000000'::uuid));

create table public.item_tags (
  item_id    uuid not null references public.items on delete cascade,
  tag_id     uuid not null references public.tags  on delete cascade,
  origin     text not null default 'ai' check (origin in ('ai','user')),
  confidence real check (confidence between 0 and 1),
  confirmed  boolean not null default false,
  created_at timestamptz not null default now(),
  primary key (item_id, tag_id)
);
create index item_tags_tag_idx on public.item_tags (tag_id);

-- ---------- themes: why it matters to Diana ----------
create table public.themes (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users on delete cascade,
  created_at  timestamptz not null default now(),
  name        text not null,
  description text,
  origin      text not null default 'ai' check (origin in ('ai','user')),
  canvas_x    real,
  canvas_y    real,
  color       text
);

create table public.item_themes (
  item_id    uuid not null references public.items  on delete cascade,
  theme_id   uuid not null references public.themes on delete cascade,
  origin     text not null default 'ai' check (origin in ('ai','user')),
  confirmed  boolean not null default false,
  created_at timestamptz not null default now(),
  primary key (item_id, theme_id)
);

-- ---------- links: arrows on the canvas + evidence links ----------
create table public.links (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid() references auth.users on delete cascade,
  created_at   timestamptz not null default now(),
  from_item_id uuid not null references public.items on delete cascade,
  to_item_id   uuid not null references public.items on delete cascade,
  label        text not null default 'related'
               check (label in ('causes','supports','contradicts','related')),
  origin       text not null default 'user' check (origin in ('ai','user')),
  confirmed    boolean not null default true,
  check (from_item_id <> to_item_id)
);

-- ---------- capture_keys: lets the iPhone Shortcut / bookmarklet save ----------
-- Only a hash is stored; the real key is shown once when created.
create table public.capture_keys (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid() references auth.users on delete cascade,
  created_at   timestamptz not null default now(),
  key_hash     text not null unique,
  label        text,
  last_used_at timestamptz,
  revoked_at   timestamptz
);

-- ============================================================
-- Row Level Security: each row is visible only to its owner.
-- ============================================================
alter table public.items        enable row level security;
alter table public.attachments  enable row level security;
alter table public.sources      enable row level security;
alter table public.tags         enable row level security;
alter table public.item_tags    enable row level security;
alter table public.themes       enable row level security;
alter table public.item_themes  enable row level security;
alter table public.links        enable row level security;
alter table public.capture_keys enable row level security;

create policy "own items"        on public.items        for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own attachments"  on public.attachments  for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own sources"      on public.sources      for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own themes"       on public.themes       for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own links"        on public.links        for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own capture keys" on public.capture_keys for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- tags: read built-in + own; write own only
create policy "read tags"   on public.tags for select to authenticated using (user_id is null or user_id = auth.uid());
create policy "insert tags" on public.tags for insert to authenticated with check (user_id = auth.uid());
create policy "update tags" on public.tags for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "delete tags" on public.tags for delete to authenticated using (user_id = auth.uid());

-- join tables: allowed if you own the item
create policy "own item_tags" on public.item_tags for all to authenticated
  using (exists (select 1 from public.items i where i.id = item_id and i.user_id = auth.uid()))
  with check (exists (select 1 from public.items i where i.id = item_id and i.user_id = auth.uid()));
create policy "own item_themes" on public.item_themes for all to authenticated
  using (exists (select 1 from public.items i where i.id = item_id and i.user_id = auth.uid()))
  with check (exists (select 1 from public.items i where i.id = item_id and i.user_id = auth.uid()));

-- ============================================================
-- Seed built-in tags (English + Korean)
-- ============================================================
insert into public.tags (name_en, name_ko, kind, is_system, color) values
  ('App Concept',      '앱 아이디어',   'type', true, '#B5D4F4'),
  ('Observed Problem', '관찰된 문제',   'type', true, '#FAC775'),
  ('Market Trend',     '시장 트렌드',   'type', true, '#9FE1CB'),
  ('Business Model',   '비즈니스 모델', 'type', true, '#CECBF6'),
  ('Signal/Evidence',  '신호·근거',     'type', true, '#F5C4B3'),
  ('Inspiration',      '영감',          'type', true, '#F4C0D1'),
  ('Aesthetics',       '미적 감각',     'lens', true, null),
  ('Customer Insight', '고객 인사이트', 'lens', true, null),
  ('Global',           '글로벌',        'lens', true, null),
  ('Monetization',     '수익화',        'lens', true, null),
  ('Tech/AI',          '기술·AI',       'lens', true, null),
  ('pain',             '고충',          'signal', true, null),
  ('spend',            '지출',          'signal', true, null),
  ('workaround',       '우회 방법',     'signal', true, null),
  ('trend',            '트렌드',        'signal', true, null);

insert into public.tags (name_en, name_ko, kind, is_system, parent_id)
select s.name_en, s.name_ko, 'lens', true, p.id
from (values
  ('Aesthetics',       'UI/interaction',              'UI·인터랙션'),
  ('Aesthetics',       'brand/visual identity',       '브랜드·비주얼'),
  ('Aesthetics',       'content/tone',                '콘텐츠·톤'),
  ('Aesthetics',       'physical/packaging',          '실물·패키징'),
  ('Customer Insight', 'direct quote',                '직접 인용'),
  ('Customer Insight', 'observed behavior',           '관찰된 행동'),
  ('Customer Insight', 'workaround',                  '우회 방법'),
  ('Customer Insight', 'unmet need',                  '충족되지 않은 니즈'),
  ('Global',           'KR',                          '한국'),
  ('Global',           'TW',                          '대만'),
  ('Global',           'JP',                          '일본'),
  ('Global',           'NA',                          '북미'),
  ('Global',           'other market',                '기타 시장'),
  ('Global',           'localization/culture gap',    '현지화·문화 차이'),
  ('Global',           'cross-border opportunity',    '국경 간 기회'),
  ('Monetization',     'pricing',                     '가격'),
  ('Monetization',     'revenue model',               '수익 모델'),
  ('Monetization',     'willingness-to-pay signal',   '지불 의향 신호'),
  ('Monetization',     'cost/margin',                 '비용·마진'),
  ('Tech/AI',          'AI capability',               'AI 역량'),
  ('Tech/AI',          'new platform/tool',           '새 플랫폼·도구'),
  ('Tech/AI',          'automation',                  '자동화'),
  ('Tech/AI',          'build-feasibility',           '구현 가능성')
) as s(parent_name, name_en, name_ko)
join public.tags p on p.name_en = s.parent_name and p.kind = 'lens' and p.parent_id is null and p.user_id is null;

-- ============================================================
-- Storage: private bucket for screenshots/photos/PDFs.
-- Files live under <user_id>/<item_id>/<file>, readable only by owner.
-- ============================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('captures', 'captures', false, 10485760,
        array['image/png','image/jpeg','image/webp','image/heic','image/heif','image/gif','application/pdf'])
on conflict (id) do nothing;

create policy "read own captures"   on storage.objects for select to authenticated
  using (bucket_id = 'captures' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "upload own captures" on storage.objects for insert to authenticated
  with check (bucket_id = 'captures' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "update own captures" on storage.objects for update to authenticated
  using (bucket_id = 'captures' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "delete own captures" on storage.objects for delete to authenticated
  using (bucket_id = 'captures' and (storage.foldername(name))[1] = auth.uid()::text);
