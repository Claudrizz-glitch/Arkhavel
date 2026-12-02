-- 0047 — Arcanismo na ficha inclui os contratos gerais (pedido de 2026-12-02).
-- grant_spell passa a aceitar contratos gerais (spells.kind = 'contrato'); cast_spell continua recusando o uso, porque
-- _spell_block segue barrando contratos: eles ficam registrados na ficha, mas não são conjurados com Mana.
create or replace function public.grant_spell(p_char uuid, p_spell uuid, p_note text default ''::text)
returns void language plpgsql security definer set search_path to 'public' as $$
declare ch characters; sp spells; v_block text;
begin
  select * into ch from characters where id = p_char for update;
  if not found then raise exception 'ficha_nao_encontrada'; end if;
  perform public._need_gm(ch.campaign_id);
  select * into sp from spells where id = p_spell and (campaign_id is null or campaign_id = ch.campaign_id) and status <> 'archived';
  if not found then raise exception 'feitico_nao_encontrado'; end if;
  if sp.kind <> 'contrato' then
    v_block := public._spell_block(ch, sp);
    if v_block is not null then raise exception '%', v_block using errcode = 'P0001'; end if;
  end if;
  insert into character_spells(character_id, spell_id, granted_by, note) values (p_char, p_spell, auth.uid(), coalesce(p_note,''));
  perform public._log(ch.campaign_id, p_char, 'conceder_feitico', jsonb_build_object('spell', sp.name), '{}', null);
exception when unique_violation then raise exception 'feitico_ja_concedido';
end $$;

-- Kael: a regra de combate que estava em "Condições" passa para a descrição do personagem.
update public.characters
   set description = 'Possui as 22 bênçãos fragmentadas, mas só usa até 5 por dia, escolhidas durante o combate, e respeita o cooldown de cada uma. É imune a dano mágico.',
       special_combat_notes = '', version = version + 1
 where name = 'Kael' and description = '' and special_combat_notes like 'Possui as 22 bênçãos fragmentadas%';
