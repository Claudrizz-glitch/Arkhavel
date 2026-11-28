-- 0041 — Presságios do Baralho Arcano visíveis só para o Mestre (pedido de 2026-11-28).
-- Saem de items.properties (leitura pública) e do histórico da ficha (que o jogador lê). Sem textos neste arquivo.
create table if not exists public.item_secrets (
  item_id uuid primary key references public.items(id) on delete cascade,
  omens jsonb not null default '[]'::jsonb check (jsonb_typeof(omens) = 'array'),
  updated_at timestamptz not null default now()
);
alter table public.item_secrets enable row level security;
revoke all on public.item_secrets from anon, authenticated;
grant select, insert, update, delete on public.item_secrets to authenticated;
create policy item_secrets_master on public.item_secrets for all to authenticated using (public.is_master()) with check (public.is_master());
create trigger touch_item_secrets before update on public.item_secrets for each row execute function public.tg_touch();

insert into public.item_secrets(item_id, omens)
  select id, properties->'omens' from public.items where properties ? 'omens'
  on conflict (item_id) do nothing;
update public.items set properties = properties - 'omens' where properties ? 'omens';

create or replace function public.draw_omen(p_char_item uuid, p_card text default null)
returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare ci character_items; ch characters; it items; list jsonb; o jsonb;
begin
  select * into ci from character_items where id = p_char_item; if not found then raise exception 'item_nao_encontrado'; end if;
  select * into ch from characters where id = ci.character_id;
  perform public._need_gm(ch.campaign_id);
  select * into it from items where id = ci.item_id;
  if coalesce(it.properties->>'mechanic', '') <> 'baralho_arcano' then raise exception 'item_sem_mecanica'; end if;
  select omens into list from item_secrets where item_id = it.id;
  if coalesce(jsonb_array_length(list), 0) = 0 then raise exception 'carta_invalida'; end if;
  if p_card is null then o := list->(floor(random() * jsonb_array_length(list))::int);
  else select x into o from jsonb_array_elements(list) x where x->>'card' = p_card; end if;
  if o is null then raise exception 'carta_invalida'; end if;
  -- o histórico guarda só o nome da carta: o presságio não vai para o jogador
  perform public._log(ch.campaign_id, ch.id, 'tirar_carta', jsonb_build_object('escolhida', p_card is not null), o - 'text', null);
  return o;
end $$;
