-- 0002: keep Diana's why-answer word for word, plus an AI grammar-polished version.
alter table public.items add column if not exists why_polished text;
