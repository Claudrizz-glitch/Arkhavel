-- Troca de slot: CD 15, mais 1 por troca simultânea além da primeira. Não há mais contador até o repouso.
drop function if exists public.spell_swap(uuid, uuid, uuid, integer);
create or replace function public.spell_swap(p_char uuid, p_in uuid, p_out uuid, p_roll integer, p_count integer default 1)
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
  v_cd := 15 + greatest(coalesce(p_count, 1), 1) - 1;
  v_ok := v_eff >= v_cd;
  update characters set version = version + 1 where id = p_char;
  if v_ok then
    update character_spells set slotted = false where character_id = p_char and spell_id = p_out;
    update character_spells set slotted = true where character_id = p_char and spell_id = p_in;
    v_rec := 0;
  else
    v_base := coalesce(sp.cost_step, sp.mana_cost, 0);
    v_rec := v_base / 2;
    if v_rec > 0 then v_dmg := public.apply_damage(p_char, v_rec, null, 'fisico', true); end if;
  end if;
  perform public._log(ch.campaign_id, p_char, 'trocar_slot', jsonb_build_object('entra', sp.name, 'sai', so.name, 'dado', p_roll, 'cd', v_cd, 'simultaneas', p_count), jsonb_build_object('sucesso', v_ok, 'recuo', v_rec), null);
  return jsonb_build_object('success', v_ok, 'cd', v_cd, 'effective_roll', v_eff, 'roll', p_roll, 'roll_bonus', r.feat_bonus, 'recoil', v_rec, 'spell', sp.name, 'out', so.name, 'damage', v_dmg);
end $function$;

revoke execute on function public.spell_swap(uuid, uuid, uuid, integer, integer) from public, anon;
grant execute on function public.spell_swap(uuid, uuid, uuid, integer, integer) to authenticated;
drop function if exists public.spell_rest(uuid);
