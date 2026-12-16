-- Slots de feitiço (decisão do Mestre, 2026-12-15).
-- Arsenal = todos os feitiços da ficha; só os que estão em slot podem ser conjurados.
-- Slots: nível 1 = 3; 4 no 3; 5 no 5; 6 no 8; 7 no 13; 8 no 21.
-- Sem slot: Ruptura, feitiços vindos de item e contratos gerais. A Justiça conjura fora do slot com +50% de Mana.
-- Troca: Teste de Feitos Mágicos CD 15 +1 por troca (zera no repouso). Falha: recuo de metade do custo base e o feitiço é conjurado, sem entrar no slot.

alter table public.character_spells add column if not exists slotted boolean not null default false;
alter table public.characters add column if not exists slot_swaps integer not null default 0;

create or replace function public.spell_slots(p_level integer) returns integer language sql immutable as $$
  select 2 + (select count(*)::int from unnest(array[1, 3, 5, 8, 13, 21]) l where l <= greatest(coalesce(p_level, 1), 1));
$$;

create or replace function public._spell_exempt(p_spell uuid, p_note text) returns boolean language sql stable security definer set search_path to 'public' as $$
  select coalesce((select s.kind = 'contrato' or s.name = 'Ruptura' from spells s where s.id = p_spell), false) or coalesce(p_note, '') ilike 'Concedido pelo %';
$$;

create or replace function public._spell_in_slot(p_char uuid, p_spell uuid) returns boolean language sql stable security definer set search_path to 'public' as $$
  select exists (select 1 from character_spells cs where cs.character_id = p_char and cs.spell_id = p_spell and (cs.slotted or public._spell_exempt(cs.spell_id, cs.note)));
$$;

create or replace function public._slots_used(p_char uuid) returns integer language sql stable security definer set search_path to 'public' as $$
  select count(*)::int from character_spells cs where cs.character_id = p_char and cs.slotted and not public._spell_exempt(cs.spell_id, cs.note);
$$;

-- Feitiço novo na ficha ocupa um slot livre, se houver (cópias de campanha também).
create or replace function public.tg_spell_autoslot() returns trigger language plpgsql security definer set search_path to 'public' as $$
declare lv int;
begin
  if public._spell_exempt(new.spell_id, new.note) then new.slotted := false; return new; end if;
  select level into lv from characters where id = new.character_id;
  if not new.slotted and public._slots_used(new.character_id) < public.spell_slots(lv) then new.slotted := true; end if;
  return new;
end $$;
drop trigger if exists spell_autoslot on public.character_spells;
create trigger spell_autoslot before insert on public.character_spells for each row execute function public.tg_spell_autoslot();

-- Fichas atuais: os primeiros feitiços (por data) ocupam os slots.
do $do$
begin
  perform set_config('request.jwt.claims','{"sub":"b2729a3a-03d5-4f48-80a8-4a10e261ba83","role":"authenticated"}', true);
  update public.character_spells cs set slotted = true
    from (select cs2.character_id, cs2.spell_id, row_number() over (partition by cs2.character_id order by cs2.granted_at, cs2.spell_id) rn, c.level
            from public.character_spells cs2 join public.characters c on c.id = cs2.character_id
           where not public._spell_exempt(cs2.spell_id, cs2.note)) x
   where cs.character_id = x.character_id and cs.spell_id = x.spell_id and x.rn <= public.spell_slots(x.level);
end
$do$;

-- Conjurar: só em slot (ou isento). A Justiça conjura fora do slot por +50% de Mana; p_forced vem de uma troca que falhou.
drop function if exists public.cast_spell(uuid, uuid, integer, text, integer);
create or replace function public.cast_spell(p_character uuid, p_spell uuid, p_roll integer default null, p_key text default null, p_invested integer default null, p_forced boolean default false)
 returns jsonb language plpgsql security definer set search_path to 'public' as $function$
declare ch characters; sp spells; r races; v_blocked boolean; v_res jsonb; v_id uuid; v_prev jsonb; v_block text; v_eff int; v_cost int; v_base int; v_cd int; v_mult numeric; v_deck boolean; v_sur boolean := false;
begin
  select * into ch from characters where id = p_character for update;
  if not found then raise exception 'ficha_nao_encontrada'; end if;
  perform public._need_gm(ch.campaign_id);
  if p_key is not null then v_prev := public._idem(ch.campaign_id, p_key); if v_prev is not null then return v_prev || '{"replayed":true}'; end if; end if;
  if ch.status = 'morta' then raise exception 'ficha_morta'; end if;
  select * into sp from spells where id = p_spell;
  if not found then raise exception 'feitico_nao_encontrado'; end if;
  if sp.passive then raise exception 'feitico_nao_castavel: % é uma regra passiva resolvida manualmente pelo Mestre', sp.name using errcode = 'P0001'; end if;
  if not exists (select 1 from character_spells where character_id = p_character and spell_id = p_spell) then raise exception 'feitico_nao_pertence_a_ficha'; end if;
  v_block := public._spell_block(ch, sp);
  if v_block is not null then raise exception '%', v_block using errcode = 'P0001'; end if;
  if not public._spell_in_slot(p_character, p_spell) and not p_forced then
    if exists (select 1 from character_blessings cb join blessings b on b.id = cb.blessing_id where cb.character_id = p_character and b.name = 'A Justiça') then v_sur := true;
    else raise exception 'feitico_fora_do_slot: % está no arsenal, mas não em um slot. Troque um slot (Teste de Feitos Mágicos) antes de conjurar', sp.name using errcode = 'P0001'; end if;
  end if;
  if ch.mana_current is null then raise exception 'raca_sem_mana'; end if;
  select coalesce(bool_or(blocks_mana), false) into v_blocked from character_modifiers where character_id = p_character and active;
  if v_blocked then raise exception 'mana_bloqueada'; end if;
  if sp.cost_step is not null then
    if p_invested is null then raise exception 'mana_investida_obrigatoria: informe a Mana investida (múltiplos de %)', sp.cost_step using errcode = 'P0001'; end if;
    if p_invested < sp.cost_step or p_invested % sp.cost_step <> 0 then raise exception 'mana_investida_invalida: use múltiplos de %', sp.cost_step using errcode = 'P0001'; end if;
    v_base := p_invested;
  else v_base := sp.mana_cost; end if;
  if v_base is null then raise exception 'custo_ausente: %', sp.mana_cost_note using errcode = 'P0001'; end if;
  if p_roll is null then raise exception 'resultado_do_dado_obrigatorio: informe o resultado do Teste de Feitos Mágicos' using errcode = 'P0001'; end if;
  v_deck := exists (select 1 from character_items ci join items it on it.id = ci.item_id where ci.character_id = p_character and it.properties->>'mechanic' = 'baralho_arcano');
  r := public._race_of(ch);
  if v_deck then
    if p_roll < 1 or p_roll > 6 then raise exception 'resultado_do_dado_invalido: com o Baralho Arcano informe o 1d6 (1 a 6); o resultado é 15 + 1d6' using errcode = 'P0001'; end if;
    v_eff := 15 + p_roll + r.feat_bonus;
  else
    if p_roll < 1 or p_roll > 20 then raise exception 'resultado_do_dado_invalido: use um inteiro de 1 a 20' using errcode = 'P0001'; end if;
    v_eff := p_roll + r.feat_bonus;
  end if;
  v_cd := sp.cd;
  if v_eff <= 1 then v_cost := v_base * 2;
  elsif v_cd is null or v_cd <= 1 or v_eff >= v_cd then v_cost := v_base;
  else v_cost := least(v_base * 2, ceil(v_base::numeric * (2 * v_cd - 1 - v_eff) / (v_cd - 1))::int);
  end if;
  if v_sur then v_cost := ceil(v_cost * 1.5)::int; end if;
  v_mult := case when v_base = 0 then 1 else round(v_cost::numeric / v_base, 2) end;
  if ch.mana_current < v_cost then raise exception 'mana_insuficiente: tem %, custa % (base %, multiplicador %)', ch.mana_current, v_cost, v_base, v_mult using errcode = 'P0001'; end if;
  update characters set mana_current = mana_current - v_cost, version = version + 1 where id = p_character;
  v_res := jsonb_build_object('spell', sp.name, 'base_cost', v_base, 'cost', v_cost, 'applied', v_cost, 'roll', p_roll, 'roll_bonus', r.feat_bonus, 'effective_roll', v_eff,
    'multiplier', v_mult, 'mana_before', ch.mana_current, 'mana_after', ch.mana_current - v_cost, 'cd', sp.cd, 'invested', p_invested, 'deck', v_deck, 'out_of_slot', v_sur, 'forced', p_forced);
  v_id := public._log(ch.campaign_id, p_character, 'usar_feitico', jsonb_build_object('spell_id', p_spell, 'roll', p_roll, 'invested', p_invested, 'fora_do_slot', v_sur, 'forcado', p_forced), v_res, p_key);
  return v_res || jsonb_build_object('action_id', v_id);
end $function$;

-- Troca de slot: Teste de Feitos Mágicos, CD 15 + 1 por troca já feita (zera no repouso).
create or replace function public.spell_swap(p_char uuid, p_in uuid, p_out uuid, p_roll integer)
 returns jsonb language plpgsql security definer set search_path to 'public' as $function$
declare ch characters; sp spells; so spells; r races; v_deck boolean; v_eff int; v_cd int; v_ok boolean; v_base int; v_rec int; v_dmg jsonb; v_slots int; v_row character_spells;
begin
  select * into ch from characters where id = p_char for update;
  if not found then raise exception 'ficha_nao_encontrada'; end if;
  perform public._need_gm(ch.campaign_id);
  if ch.status = 'morta' then raise exception 'ficha_morta'; end if;
  select * into sp from spells where id = p_in;
  if not found then raise exception 'feitico_nao_encontrado'; end if;
  select * into v_row from character_spells where character_id = p_char and spell_id = p_in;
  if not found then raise exception 'feitico_nao_pertence_a_ficha'; end if;
  if public._spell_exempt(p_in, v_row.note) then raise exception 'sem_slot: % não ocupa slot', sp.name using errcode = 'P0001'; end if;
  if v_row.slotted then raise exception 'ja_no_slot: % já está em um slot', sp.name using errcode = 'P0001'; end if;
  if public._spell_block(ch, sp) is not null then raise exception '%', public._spell_block(ch, sp) using errcode = 'P0001'; end if;
  v_slots := public.spell_slots(ch.level);
  if public._slots_used(p_char) < v_slots then raise exception 'ha_slot_livre: existe slot livre, coloque o feitiço direto no slot' using errcode = 'P0001'; end if;
  select * into so from spells where id = p_out;
  if not exists (select 1 from character_spells cs where cs.character_id = p_char and cs.spell_id = p_out and cs.slotted) then raise exception 'feitico_a_sair_invalido: escolha um feitiço que esteja em slot' using errcode = 'P0001'; end if;
  if p_roll is null then raise exception 'resultado_do_dado_obrigatorio: informe o resultado do Teste de Feitos Mágicos' using errcode = 'P0001'; end if;
  v_deck := exists (select 1 from character_items ci join items it on it.id = ci.item_id where ci.character_id = p_char and it.properties->>'mechanic' = 'baralho_arcano');
  r := public._race_of(ch);
  if v_deck then
    if p_roll < 1 or p_roll > 6 then raise exception 'resultado_do_dado_invalido: com o Baralho Arcano informe o 1d6 (1 a 6)' using errcode = 'P0001'; end if;
    v_eff := 15 + p_roll + r.feat_bonus;
  else
    if p_roll < 1 or p_roll > 20 then raise exception 'resultado_do_dado_invalido: use um inteiro de 1 a 20' using errcode = 'P0001'; end if;
    v_eff := p_roll + r.feat_bonus;
  end if;
  v_cd := 15 + ch.slot_swaps;
  v_ok := v_eff >= v_cd;
  update characters set slot_swaps = slot_swaps + 1, version = version + 1 where id = p_char;
  if v_ok then
    update character_spells set slotted = false where character_id = p_char and spell_id = p_out;
    update character_spells set slotted = true where character_id = p_char and spell_id = p_in;
    v_rec := 0;
  else
    v_base := coalesce(sp.cost_step, sp.mana_cost, 0);
    v_rec := v_base / 2;
    if v_rec > 0 then v_dmg := public.apply_damage(p_char, v_rec, null, 'fisico', true); end if;
  end if;
  perform public._log(ch.campaign_id, p_char, 'trocar_slot', jsonb_build_object('entra', sp.name, 'sai', so.name, 'dado', p_roll, 'cd', v_cd), jsonb_build_object('sucesso', v_ok, 'recuo', v_rec), null);
  return jsonb_build_object('success', v_ok, 'cd', v_cd, 'effective_roll', v_eff, 'roll', p_roll, 'roll_bonus', r.feat_bonus, 'recoil', v_rec, 'swaps', ch.slot_swaps + 1, 'spell', sp.name, 'out', so.name, 'damage', v_dmg);
end $function$;

-- Repouso: zera o contador de trocas (a CD volta a 15).
create or replace function public.spell_rest(p_char uuid) returns jsonb language plpgsql security definer set search_path to 'public' as $function$
declare ch characters;
begin
  select * into ch from characters where id = p_char for update;
  if not found then raise exception 'ficha_nao_encontrada'; end if;
  perform public._need_gm(ch.campaign_id);
  update characters set slot_swaps = 0, version = version + 1 where id = p_char;
  perform public._log(ch.campaign_id, p_char, 'repouso_feiticos', jsonb_build_object('trocas_antes', ch.slot_swaps), '{}', null);
  return jsonb_build_object('swaps', 0);
end $function$;

-- Ajuste direto do Mestre (sem teste): colocar ou tirar um feitiço do slot.
create or replace function public.spell_slot_gm(p_char uuid, p_spell uuid, p_on boolean) returns jsonb language plpgsql security definer set search_path to 'public' as $function$
declare ch characters; v_row character_spells; sp spells;
begin
  select * into ch from characters where id = p_char for update;
  if not found then raise exception 'ficha_nao_encontrada'; end if;
  perform public._need_gm(ch.campaign_id);
  select * into v_row from character_spells where character_id = p_char and spell_id = p_spell;
  if not found then raise exception 'feitico_nao_pertence_a_ficha'; end if;
  select * into sp from spells where id = p_spell;
  if public._spell_exempt(p_spell, v_row.note) then raise exception 'sem_slot: % não ocupa slot', sp.name using errcode = 'P0001'; end if;
  if p_on then
    if v_row.slotted then return jsonb_build_object('slotted', true); end if;
    if public._spell_block(ch, sp) is not null then raise exception '%', public._spell_block(ch, sp) using errcode = 'P0001'; end if;
    if public._slots_used(p_char) >= public.spell_slots(ch.level) then raise exception 'sem_slot_livre: todos os % slots estão ocupados', public.spell_slots(ch.level) using errcode = 'P0001'; end if;
  end if;
  update character_spells set slotted = p_on where character_id = p_char and spell_id = p_spell;
  perform public._log(ch.campaign_id, p_char, 'slot_feitico', jsonb_build_object('spell', sp.name, 'slot', p_on), '{}', null);
  return jsonb_build_object('slotted', p_on);
end $function$;

revoke execute on function public.cast_spell(uuid, uuid, integer, text, integer, boolean) from public, anon;
revoke execute on function public.spell_swap(uuid, uuid, uuid, integer) from public, anon;
revoke execute on function public.spell_rest(uuid) from public, anon;
revoke execute on function public.spell_slot_gm(uuid, uuid, boolean) from public, anon;
grant execute on function public.cast_spell(uuid, uuid, integer, text, integer, boolean) to authenticated;
grant execute on function public.spell_swap(uuid, uuid, uuid, integer) to authenticated;
grant execute on function public.spell_rest(uuid) to authenticated;
grant execute on function public.spell_slot_gm(uuid, uuid, boolean) to authenticated;

do $do$
begin
  perform set_config('request.jwt.claims','{"sub":"b2729a3a-03d5-4f48-80a8-4a10e261ba83","role":"authenticated"}', true);
  update public.blessings set effect = 'Modela o feitiço, balanceando dois status diretamente proporcionais. Pode conjurar qualquer feitiço do arsenal mesmo fora dos slots, pagando +50% de Mana.'
    where campaign_id is null and name = 'A Justiça';
end
$do$;
