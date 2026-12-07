-- 0049 — Ajuste de Vida máxima durante o combate (criaturas que crescem; fichas de Profanos com Vida própria).
-- Guarda num único modificador "Ajuste de Vida máxima" por ficha, que some junto com ela.
create or replace function public.adjust_max_hp(p_character uuid, p_delta integer)
returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare ch characters; v_mod uuid; v_old int; v_max int; v_new int;
begin
  select * into ch from characters where id = p_character for update;
  if not found then raise exception 'ficha_nao_encontrada'; end if;
  perform public._need_gm(ch.campaign_id);
  if ch.status = 'morta' then raise exception 'ficha_morta'; end if;
  if ch.hp_current is null then raise exception 'raca_sem_vida'; end if;
  if p_delta is null or p_delta = 0 or abs(p_delta) > 100000 then raise exception 'quantidade_invalida'; end if;
  select max_hp into v_old from v_characters where id = p_character;
  select id into v_mod from character_modifiers where character_id = p_character and source = 'Ajuste de Vida máxima' and active limit 1;
  if v_mod is null then
    insert into character_modifiers(character_id, source, hp_bonus, note, created_by) values (p_character, 'Ajuste de Vida máxima', p_delta, '', auth.uid());
  else
    update character_modifiers set hp_bonus = hp_bonus + p_delta where id = v_mod;
  end if;
  select max_hp into v_max from v_characters where id = p_character;
  -- ao aumentar, a Vida atual sobe junto; ao reduzir, só é cortada se passar do novo máximo
  v_new := least(v_max, ch.hp_current + greatest(0, v_max - v_old));
  update characters set hp_current = v_new, version = version + 1 where id = p_character;
  perform public._log(ch.campaign_id, p_character, 'correcao_manual', jsonb_build_object('motivo', 'Vida máxima', 'ajuste', p_delta),
    jsonb_build_object('hp', jsonb_build_array(ch.hp_current, v_new)), null);
  return jsonb_build_object('max_hp', v_max, 'hp', v_new);
end $$;
revoke all on function public.adjust_max_hp(uuid, integer) from public, anon;
grant execute on function public.adjust_max_hp(uuid, integer) to authenticated;
