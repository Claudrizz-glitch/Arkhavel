-- 0042 — Dados de bênçãos em tags (pedido de 2026-11-28). Só acrescenta colunas; os textos são editados no banco.
alter table public.blessings
  add column if not exists range_text text not null default '',
  add column if not exists duration_text text not null default '',
  add column if not exists damage_text text not null default '',
  add column if not exists healing_text text not null default '';
