-- 0044 — Duplicar a campanha no ponto em que está (pedido de 2026-11-29): usado para os dois presentes do eclipse.
-- A cópia é uma campanha nova e independente, com os mesmos membros e o estado atual de tudo:
-- fichas (Vida, Mana, Sanidade, nível, itens e o estado de cada item, bênçãos, feitiços, contratos, modificadores,
-- sangramentos e absorções de mana), relógio e turno, sessões com roteiro, cards e combates com participantes.
-- Fica de fora: o histórico de ações (a cópia começa limpa) e as fotos do Elmo Imortal (sheet_snapshots),
-- porque elas apontam para as fichas originais e um "retornar" na cópia alteraria a campanha de origem.
-- Conteúdo próprio da campanha (itens, feitiços, bênçãos, criaturas e regiões com campaign_id) não é copiado:
-- as fichas copiadas continuam usando os mesmos registros.

create or replace function public.fork_campaign(p_campaign uuid, p_name text)
returns uuid language plpgsql security definer set search_path to 'public' as $$
declare
  src campaigns; v uuid;
begin
  perform public._need_gm(p_campaign);
  if p_name is null or length(trim(p_name)) < 1 or length(trim(p_name)) > 120 then
    raise exception 'nome_invalido' using errcode = 'P0001'; end if;
  select * into src from campaigns where id = p_campaign for share;

  insert into campaigns (name, description, owner_id, current_turn, turn_seconds, regen_interval_turns, regen_hp, regen_mana,
                         max_sheets_per_player, max_common_blessings, auto_level_up, calendar_config, blessing_levels)
  values (trim(p_name), src.description, src.owner_id, src.current_turn, src.turn_seconds, src.regen_interval_turns, src.regen_hp,
          src.regen_mana, src.max_sheets_per_player, src.max_common_blessings, src.auto_level_up, src.calendar_config, src.blessing_levels)
  returning id into v;

  insert into campaign_members (campaign_id, user_id, role)
  select v, user_id, role from campaign_members where campaign_id = p_campaign;

  -- Fichas: mapa id antigo -> id novo
  create temp table _ch on commit drop as
    select id as old_id, gen_random_uuid() as new_id from characters where campaign_id = p_campaign;
  insert into characters (id, campaign_id, kind, owner_id, created_by, name, title_line, description, inventory_text, narrative_notes,
                          portrait_url, race_slug, variant_slug, origin_race_slug, progression_slug, level, xp, hp_current, mana_current,
                          sanity_current, reach_m, special_combat_notes, status, last_regen_turn, version, bar_not_full_since, player_template)
  select m.new_id, v, c.kind, c.owner_id, c.created_by, c.name, c.title_line, c.description, c.inventory_text, c.narrative_notes,
         c.portrait_url, c.race_slug, c.variant_slug, c.origin_race_slug, c.progression_slug, c.level, c.xp, c.hp_current, c.mana_current,
         c.sanity_current, c.reach_m, c.special_combat_notes, c.status, c.last_regen_turn, c.version, c.bar_not_full_since, c.player_template
  from characters c join _ch m on m.old_id = c.id;

  -- Itens de cada ficha (com mapa, porque modificadores podem apontar para um item da ficha)
  create temp table _ci on commit drop as
    select ci.id as old_id, gen_random_uuid() as new_id from character_items ci join _ch m on m.old_id = ci.character_id;
  insert into character_items (id, character_id, item_id, quantity, equipped, state, granted_by, granted_at, note)
  select x.new_id, m.new_id, ci.item_id, ci.quantity, ci.equipped, ci.state, ci.granted_by, ci.granted_at, ci.note
  from character_items ci join _ci x on x.old_id = ci.id join _ch m on m.old_id = ci.character_id;

  -- Feitiços: os gatilhos de inserção (Ruptura, Baralho) já podem ter concedido alguns; a cópia fica igual à original
  insert into character_spells (character_id, spell_id, granted_by, granted_at, note)
  select m.new_id, cs.spell_id, cs.granted_by, cs.granted_at, cs.note
  from character_spells cs join _ch m on m.old_id = cs.character_id
  on conflict (character_id, spell_id) do update set granted_by = excluded.granted_by, granted_at = excluded.granted_at, note = excluded.note;
  delete from character_spells n using _ch m
  where n.character_id = m.new_id
    and not exists (select 1 from character_spells o where o.character_id = m.old_id and o.spell_id = n.spell_id);

  insert into character_blessings (character_id, blessing_id, granted_by, granted_at, exception_override, note, auto_granted, complete)
  select m.new_id, cb.blessing_id, cb.granted_by, cb.granted_at, cb.exception_override, cb.note, cb.auto_granted, cb.complete
  from character_blessings cb join _ch m on m.old_id = cb.character_id
  on conflict do nothing;

  insert into character_contracts (character_id, name, description, periculosidade, origin, state, granted_by, granted_at)
  select m.new_id, cc.name, cc.description, cc.periculosidade, cc.origin, cc.state, cc.granted_by, cc.granted_at
  from character_contracts cc join _ch m on m.old_id = cc.character_id;

  insert into character_modifiers (character_id, source, hp_multiplier, aa_dice_count_multiplier, blocks_mana, active, note,
                                   created_by, created_at, char_item_id, kind, hp_bonus)
  select m.new_id, md.source, md.hp_multiplier, md.aa_dice_count_multiplier, md.blocks_mana, md.active, md.note,
         md.created_by, md.created_at, x.new_id, md.kind, md.hp_bonus
  from character_modifiers md join _ch m on m.old_id = md.character_id left join _ci x on x.old_id = md.char_item_id;

  insert into character_bleedings (character_id, kind, grade, rate_percent, note, active, started_turn, last_applied_turn, ended_turn,
                                   started_by, ended_by, ended_reason, created_at, flat_damage, turns_left)
  select m.new_id, b.kind, b.grade, b.rate_percent, b.note, b.active, b.started_turn, b.last_applied_turn, b.ended_turn,
         b.started_by, b.ended_by, b.ended_reason, b.created_at, b.flat_damage, b.turns_left
  from character_bleedings b join _ch m on m.old_id = b.character_id;

  insert into mana_absorptions (character_id, source_character_id, mode, rate_per_second, started_turn, last_turn, ended_turn,
                                active, ended_reason, total_absorbed, started_by, created_at)
  select m.new_id, coalesce(s.new_id, a.source_character_id), a.mode, a.rate_per_second, a.started_turn, a.last_turn, a.ended_turn,
         a.active, a.ended_reason, a.total_absorbed, a.started_by, a.created_at
  from mana_absorptions a join _ch m on m.old_id = a.character_id left join _ch s on s.old_id = a.source_character_id;

  -- Sessões, roteiro e cards
  create temp table _ss on commit drop as
    select id as old_id, gen_random_uuid() as new_id from sessions where campaign_id = p_campaign;
  insert into sessions (id, campaign_id, number, title, date_label, public_notes, started_at, created_at, start_turn)
  select x.new_id, v, s.number, s.title, s.date_label, s.public_notes, s.started_at, s.created_at, s.start_turn
  from sessions s join _ss x on x.old_id = s.id;
  insert into session_gm (session_id, script, gm_notes)
  select x.new_id, g.script, g.gm_notes from session_gm g join _ss x on x.old_id = g.session_id;
  insert into campaign_cards (campaign_id, session_id, title, body_md, visible, sort_order, created_at)
  select v, x.new_id, cc.title, cc.body_md, cc.visible, cc.sort_order, cc.created_at
  from campaign_cards cc left join _ss x on x.old_id = cc.session_id where cc.campaign_id = p_campaign;

  -- Combates (inclusive o que estiver em andamento, na mesma rodada e vez)
  create temp table _en on commit drop as
    select id as old_id, gen_random_uuid() as new_id from encounters where campaign_id = p_campaign;
  insert into encounters (id, campaign_id, name, status, round, current_position, created_by, created_at, ended_at)
  select x.new_id, v, e.name, e.status, e.round, e.current_position, e.created_by, e.created_at, e.ended_at
  from encounters e join _en x on x.old_id = e.id;
  insert into encounter_participants (encounter_id, character_id, display_name, initiative, position, revealed)
  select x.new_id, coalesce(m.new_id, p.character_id), p.display_name, p.initiative, p.position, p.revealed
  from encounter_participants p join _en x on x.old_id = p.encounter_id left join _ch m on m.old_id = p.character_id;

  perform public._log(v, null, 'duplicar_campanha', jsonb_build_object('origem', p_campaign, 'origem_nome', src.name), '{}', null);
  perform public._log(p_campaign, null, 'duplicar_campanha', jsonb_build_object('copia', v, 'copia_nome', trim(p_name)), '{}', null);
  return v;
end $$;

revoke all on function public.fork_campaign(uuid, text) from public, anon;
grant execute on function public.fork_campaign(uuid, text) to authenticated;
