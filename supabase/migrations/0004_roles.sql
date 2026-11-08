-- Sort by role (docs/decisions/2026-11-09-sort-by-role.md)
-- Role = what you'll DO with a post (Type = what it IS).
alter table public.items
  add column if not exists role text check (role in ('reference','idea','model','blueprint','evidence')),
  add column if not exists role_confidence real,
  add column if not exists role_confirmed boolean not null default false;

-- New link label: a reference / blueprint "used for" an idea.
alter table public.links drop constraint if exists links_label_check;
alter table public.links add constraint links_label_check
  check (label in ('causes','supports','contradicts','related','used_for'));
