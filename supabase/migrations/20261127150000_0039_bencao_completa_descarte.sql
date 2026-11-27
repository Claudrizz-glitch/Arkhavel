-- 0039 — Decisões do Mestre (2026-11-27): sem "exceção do Mestre" nas bênçãos; descrição secreta da Bênção Completa;
-- jogador descarta os próprios itens (menos os permanentes); Mestre altera quantidade e observação de itens.
-- ATENÇÃO: o repositório é público. Os TEXTOS das bênçãos completas ficam só no banco; não os coloque em arquivos.

-- 1) Limite natural das fragmentadas. O parâmetro p_override continua na assinatura (compatibilidade), mas é ignorado.
do $$
declare d text; n text;
begin
  d := pg_get_functiondef('public.grant_blessing'::regproc);
  n := replace(d, 'if not p_override then', 'if true then  -- limite natural: não existe exceção');
  n := replace(n, 'values (p_char, p_blessing, auth.uid(), p_override, coalesce(p_note,''''));', 'values (p_char, p_blessing, auth.uid(), false, coalesce(p_note,''''));');
  n := replace(n, '''override'', p_override', '''completa'', false');
  if n = d or position('if not p_override' in n) > 0 or position('auth.uid(), p_override' in n) > 0 then
    raise exception 'grant_blessing diferente do esperado: nada foi alterado'; end if;
  execute n;
end $$;

-- 2) O que a Bênção Completa faz: só o Mestre e quem tem aquela bênção como Completa numa ficha própria.
create table if not exists public.blessing_complete (
  blessing_id uuid primary key references public.blessings(id) on delete cascade,
  description text not null,
  updated_at timestamptz not null default now()
);
-- Anotações do Mestre sobre a forma final: ninguém além do Mestre.
create table if not exists public.blessing_final (
  blessing_id uuid primary key references public.blessings(id) on delete cascade,
  description text not null,
  updated_at timestamptz not null default now()
);
do $$
declare t text;
begin
  foreach t in array array['blessing_complete','blessing_final'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('create policy %I on public.%I for all to authenticated using (public.is_master()) with check (public.is_master())', t || '_master', t);
    execute format('create trigger %I before update on public.%I for each row execute function public.tg_touch()', 'touch_' || t, t);
  end loop;
end $$;
create policy blessing_complete_owner on public.blessing_complete for select to authenticated using (
  exists (select 1 from public.character_blessings cb join public.characters c on c.id = cb.character_id
          where cb.blessing_id = blessing_complete.blessing_id and cb.complete and c.owner_id = auth.uid()));

-- 3) Descarte pelo jogador. As restrições dos itens permanentes valem só aqui; o Mestre usa revoke_item sem travas.
create or replace function public.discard_item(p_char_item uuid, p_all boolean default false)
returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare ci character_items; ch characters; it items; m text;
begin
  select * into ci from character_items where id = p_char_item for update;
  if not found then raise exception 'item_nao_encontrado'; end if;
  select * into ch from characters where id = ci.character_id for update;
  if auth.uid() is null or ch.owner_id is distinct from auth.uid() or not public.is_member(ch.campaign_id) then
    raise exception 'sem_permissao' using errcode = '42501'; end if;
  if ch.status = 'morta' then raise exception 'ficha_morta'; end if;
  select * into it from items where id = ci.item_id; m := coalesce(it.properties->>'mechanic', '');
  if m in ('estigma', 'coracao_rubro', 'ovelha_lobo', 'olho_de_cobra', 'bau_mirral') or coalesce((ci.state->>'consumed')::boolean, false) then
    raise exception 'item_permanente: % faz parte do personagem e não pode ser descartado', it.name using errcode = 'P0001'; end if;
  if ci.quantity > 1 and not p_all then
    update character_items set quantity = quantity - 1 where id = ci.id;
  else
    if coalesce((ci.state->>'wielded')::boolean, false) then perform public._filho_drop(p_char_item, 'descartado_pelo_jogador'); end if;
    delete from character_items where id = ci.id;
  end if;
  perform public._log(ch.campaign_id, ch.id, 'remover_item', jsonb_build_object('item_id', ci.item_id, 'item', it.name, 'pelo_jogador', true), '{}', null);
  return jsonb_build_object('item', it.name);
end $$;

create or replace function public.gm_edit_item(p_char_item uuid, p_qty integer, p_note text)
returns void language plpgsql security definer set search_path to 'public' as $$
declare ci character_items; ch characters;
begin
  select * into ci from character_items where id = p_char_item for update;
  if not found then raise exception 'item_nao_encontrado'; end if;
  select * into ch from characters where id = ci.character_id;
  perform public._need_gm(ch.campaign_id);
  if p_qty is null or p_qty < 1 then raise exception 'quantidade_invalida: use um número a partir de 1' using errcode = 'P0001'; end if;
  update character_items set quantity = p_qty, note = coalesce(p_note, '') where id = p_char_item;
  perform public._log(ch.campaign_id, ch.id, 'editar_item', jsonb_build_object('item_id', ci.item_id, 'quantidade', p_qty), '{}', null);
end $$;

revoke all on function public.discard_item(uuid, boolean) from public, anon;
revoke all on function public.gm_edit_item(uuid, integer, text) from public, anon;
grant execute on function public.discard_item(uuid, boolean) to authenticated;
grant execute on function public.gm_edit_item(uuid, integer, text) to authenticated;
