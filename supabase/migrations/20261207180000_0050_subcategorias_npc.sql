-- Subcategorias na criação de NPC: Druída Puro (com a Semente da Natureza) e profanos ligados ao bestiário,
-- com o contrato de cada um carregado na ficha. "Original" = profano único, com contrato próprio.

alter table public.creatures add column if not exists contract_name text not null default '';
alter table public.creatures add column if not exists contract text not null default '';
alter table public.characters add column if not exists creature_id uuid references public.creatures(id) on delete set null;

-- Todo Druída Puro tem a Semente da Natureza (já consumida).
create or replace function public.convert_progression(p_char uuid, p_progression text, p_override boolean default false)
 returns jsonb language plpgsql security definer set search_path to 'public'
as $function$
declare ch characters; prev_r races; v v_characters; n_spells int;
begin
  select * into ch from characters where id = p_char for update;
  if not found then raise exception 'ficha_nao_encontrada'; end if;
  perform public._need_gm(ch.campaign_id);
  if p_progression <> 'druida_puro' then raise exception 'conversao_nao_suportada'; end if;
  if ch.progression_slug = 'druida_puro' then raise exception 'ja_e_druida_puro'; end if;
  if ch.status = 'morta' then raise exception 'ficha_morta'; end if;
  if not exists (select 1 from progression_rows where table_slug = p_progression and level = case when ch.level = 0 then 21 else ch.level end) then raise exception 'tabela_sem_nivel'; end if;
  prev_r := public._race_of(ch);
  update characters set progression_slug = p_progression, bar_not_full_since = null, version = version + 1 where id = p_char;
  update mana_absorptions set active = false, ended_reason = 'conversao', ended_turn = (select current_turn from campaigns where id = ch.campaign_id) where character_id = p_char and active;
  update character_bleedings set active = false, ended_reason = 'conversao', ended_turn = (select current_turn from campaigns where id = ch.campaign_id) where character_id = p_char and active and kind = 'privacao';
  select * into v from v_characters where id = p_char;
  -- recursos que a nova classificação passa a ter começam cheios; os existentes só são limitados ao novo máximo
  update characters set hp_current = case when hp_current is null then v.max_hp else least(hp_current, v.max_hp) end,
                        mana_current = case when mana_current is null then v.max_mana else least(mana_current, v.max_mana) end where id = p_char;
  insert into character_spells(character_id, spell_id, granted_by, note)
    select p_char, s.id, auth.uid(), 'Acesso concedido pela transformação em Druída Puro' from spells s
    where s.druidic and s.status <> 'archived' and (s.campaign_id is null or s.campaign_id = ch.campaign_id) on conflict do nothing;
  get diagnostics n_spells = row_count;
  insert into character_items(character_id, item_id, quantity, state, granted_by, note)
    select p_char, i.id, 1, '{"consumed": true}'::jsonb, auth.uid(), 'Druída Puro'
    from items i
    where i.campaign_id is null and i.properties->>'mechanic' = 'semente'
      and not exists (select 1 from character_items x where x.character_id = p_char and x.item_id = i.id);
  perform public._log(ch.campaign_id, p_char, 'converter_progressao', jsonb_build_object('de', ch.progression_slug, 'para', p_progression, 'raca_anterior', prev_r.name, 'raca_origem', ch.race_slug, 'feiticos_druidicos_concedidos', n_spells), '{}', null);
  return jsonb_build_object('progression', p_progression, 'previous_race', prev_r.name, 'druidic_spells_granted', n_spells);
end $function$;

drop function if exists public.create_npc_sheet(uuid, text, text, text, integer, text, text);

create function public.create_npc_sheet(p_campaign uuid, p_name text, p_race text, p_variant text default null,
  p_level integer default 1, p_title text default '', p_description text default '', p_creature uuid default null,
  p_contract_name text default null, p_contract text default null, p_periculosidade integer default null)
 returns uuid language plpgsql security definer set search_path to 'public'
as $function$
declare v uuid; r races; t bigint; cr creatures; c_name text; c_text text; c_per integer;
begin
  perform public._need_gm(p_campaign);
  select * into r from races where slug = p_race; if not found then raise exception 'raca_invalida'; end if;
  if p_level < 0 or p_level > 21 then raise exception 'nivel_invalido'; end if;
  if not exists (select 1 from progression_rows where table_slug = r.default_progression and level = case when p_level = 0 then 21 else p_level end) then raise exception 'tabela_sem_nivel'; end if;
  if p_creature is not null then
    if p_race <> 'profano' then raise exception 'criatura_so_para_profano'; end if;
    select * into cr from creatures where id = p_creature and category = 'profano' and status <> 'archived'
      and (campaign_id is null or campaign_id = p_campaign);
    if not found then raise exception 'criatura_invalida'; end if;
    c_name := coalesce(nullif(trim(cr.contract_name), ''), 'Contrato — ' || cr.name);
    c_text := cr.contract; c_per := cr.periculosidade;
  elsif p_race = 'profano' then
    c_name := nullif(trim(p_contract_name), ''); c_text := coalesce(p_contract, ''); c_per := p_periculosidade;
  end if;
  select current_turn into t from campaigns where id = p_campaign;
  insert into characters(campaign_id, kind, owner_id, created_by, name, title_line, description, race_slug, variant_slug,
    origin_race_slug, progression_slug, level, status, last_regen_turn, creature_id)
  values (p_campaign, 'mestre', null, auth.uid(), trim(p_name), coalesce(p_title,''), coalesce(p_description,''), p_race, nullif(p_variant,''),
    p_race, r.default_progression, p_level, 'ativa', t, p_creature) returning id into v;
  if p_race = 'druida' and p_variant = 'druida_puro' then perform public.convert_progression(v, 'druida_puro'); end if;
  update characters c set hp_current = vc.max_hp, mana_current = vc.max_mana from v_characters vc where vc.id = c.id and c.id = v;
  if c_name is not null then
    insert into character_contracts(character_id, name, description, periculosidade, origin, state, granted_by)
    values (v, c_name, coalesce(c_text, ''), c_per, 'inato', 'ativo', auth.uid());
  end if;
  perform public._log(p_campaign, v, 'criar_npc', jsonb_build_object('race', p_race, 'level', p_level), '{}', null);
  return v;
end $function$;

revoke all on function public.create_npc_sheet(uuid, text, text, text, integer, text, text, uuid, text, text, integer) from public, anon;
grant execute on function public.create_npc_sheet(uuid, text, text, text, integer, text, text, uuid, text, text, integer) to authenticated, service_role;

-- A duplicação de campanha também leva a ligação com o bestiário.
do $do$
declare d text;
begin
  d := pg_get_functiondef('public.fork_campaign'::regproc);
  if position('c.creature_id' in d) = 0 then
    if position('c.bar_not_full_since, c.player_template' in d) = 0 or position('bar_not_full_since, player_template)' in d) = 0 then
      raise exception 'fork_campaign mudou: ajustar a migração';
    end if;
    d := replace(d, 'c.bar_not_full_since, c.player_template', 'c.bar_not_full_since, c.player_template, c.creature_id');
    d := replace(d, 'bar_not_full_since, player_template)', 'bar_not_full_since, player_template, creature_id)');
    execute d;
  end if;
end $do$;
