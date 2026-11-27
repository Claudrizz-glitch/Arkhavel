-- 0038 — Edição direto nas páginas pelo Mestre (pedido de 2026-11-27): campos livres, cards livres, textos de página
-- e tags/ocultação das raças. Só acrescenta; não remove nada.

-- Campos livres [{ "label": "...", "value": "..." }] em todo conteúdo exibido em card.
do $$
declare t text;
begin
  foreach t in array array['rule_topics','spells','blessings','items','creatures','regions','races','race_variants'] loop
    execute format('alter table public.%I add column if not exists extra_fields jsonb not null default ''[]''::jsonb check (jsonb_typeof(extra_fields) = ''array'')', t);
  end loop;
end $$;

-- Raças: tags editáveis e opção de ocultar da página (excluir uma raça quebraria as fichas).
alter table public.races add column if not exists traits jsonb not null default '[]'::jsonb check (jsonb_typeof(traits) = 'array');
alter table public.races add column if not exists hidden boolean not null default false;

update public.races set traits = '[{"label":"Versátil","tone":"perfil"},{"label":"Mediano","tone":"perfil"}]' where slug = 'humano';
update public.races set traits = '[{"label":"Muita Vida","tone":"corpo"},{"label":"Golpes pesados","tone":"corpo"},{"label":"Sem Mana","tone":"magia"}]' where slug = 'anao';
update public.races set traits = '[{"label":"Corpo aprimorado","tone":"corpo"},{"label":"Feitiços próprios","tone":"magia"}]' where slug = 'druida';
update public.races set traits = '[{"label":"Frágil","tone":"corpo"},{"label":"Mago excepcional","tone":"magia"},{"label":"+5 em Feitos Mágicos","tone":"magia"},{"label":"Ignora ataques físicos comuns","tone":"perfil"}]' where slug = 'profano';

-- Cards livres, em qualquer página pública.
create table if not exists public.page_blocks (
  id uuid primary key default gen_random_uuid(),
  page text not null,
  title text not null default '',
  body_md text not null default '',
  extra_fields jsonb not null default '[]'::jsonb check (jsonb_typeof(extra_fields) = 'array'),
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists page_blocks_page on public.page_blocks (page, sort_order, created_at);

-- Textos fixos das páginas (títulos, subtítulos, apresentação).
create table if not exists public.page_texts (
  key text primary key,
  value text not null,
  updated_at timestamptz not null default now()
);

do $$
declare t text;
begin
  foreach t in array array['page_blocks','page_texts'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select on public.%I to anon, authenticated', t);
    execute format('grant insert, update, delete on public.%I to authenticated', t);
    execute format('create policy %I on public.%I for select to anon, authenticated using (true)', t || '_sel', t);
    execute format('create policy %I on public.%I for insert to authenticated with check (public.is_master())', t || '_ins', t);
    execute format('create policy %I on public.%I for update to authenticated using (public.is_master()) with check (public.is_master())', t || '_upd', t);
    execute format('create policy %I on public.%I for delete to authenticated using (public.is_master())', t || '_del', t);
    execute format('create trigger %I before update on public.%I for each row execute function public.tg_touch()', 'touch_' || t, t);
  end loop;
end $$;
