-- O Mestre edita um contrato individual já registrado na ficha.
create or replace function public.contract_edit(p_id uuid, p_name text, p_description text, p_periculosidade integer, p_origin text)
 returns void language plpgsql security definer set search_path to 'public' as $function$
declare cc character_contracts; ch characters;
begin
  select * into cc from character_contracts where id = p_id for update;
  if not found then raise exception 'contrato_nao_encontrado'; end if;
  select * into ch from characters where id = cc.character_id;
  perform public._need_gm(ch.campaign_id);
  if coalesce(trim(p_name), '') = '' then raise exception 'nome_obrigatorio: informe o nome do contrato' using errcode = 'P0001'; end if;
  update character_contracts set name = trim(p_name), description = coalesce(p_description, ''), periculosidade = p_periculosidade, origin = p_origin where id = p_id;
  perform public._log(ch.campaign_id, cc.character_id, 'editar_contrato', jsonb_build_object('contrato', trim(p_name)), '{}', null);
end $function$;
revoke execute on function public.contract_edit(uuid, text, text, integer, text) from public, anon;
grant execute on function public.contract_edit(uuid, text, text, integer, text) to authenticated;
