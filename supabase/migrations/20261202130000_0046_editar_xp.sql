-- 0046 — O Mestre edita o XP direto na ficha (pedido de 2026-12-02).
-- set_xp define o XP atual (progresso dentro do nível). Se o valor alcança o necessário (50 × nível), o nível sobe
-- automaticamente, como em add_xp. Nunca reduz o nível; nível 0 não evolui por XP.
create or replace function public.set_xp(p_char uuid, p_xp integer, p_reason text default '')
returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare ch characters; v_xp int; v_lvl int; v_res jsonb;
begin
  select * into ch from characters where id = p_char for update;
  if not found then raise exception 'ficha_nao_encontrada'; end if;
  perform public._need_gm(ch.campaign_id);
  if p_xp is null or p_xp < 0 then raise exception 'xp_negativo'; end if;
  v_xp := p_xp; v_lvl := ch.level;
  while v_lvl between 1 and 20 and v_xp >= 50 * v_lvl loop v_xp := v_xp - 50 * v_lvl; v_lvl := v_lvl + 1; end loop;
  update characters set xp = v_xp, level = v_lvl, version = version + 1 where id = p_char;
  if v_lvl <> ch.level then perform public._clamp(p_char); end if;
  v_res := jsonb_build_object('xp', v_xp, 'xp_required', case when v_lvl = 0 then null else 50 * v_lvl end, 'level', v_lvl, 'level_up', v_lvl > ch.level);
  perform public._log(ch.campaign_id, p_char, 'corrigir_xp', jsonb_build_object('motivo', p_reason, 'xp_informado', p_xp),
    jsonb_build_object('xp', jsonb_build_array(ch.xp, v_xp), 'nivel', jsonb_build_array(ch.level, v_lvl)), null);
  return v_res;
end $$;
