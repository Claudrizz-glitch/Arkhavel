-- Inventário (decisão do Mestre, 2026-12-15): itens arcanos em slots (1 no nível 1, 2 no 5, 3 no 13, 4 no 21, contando implantados),
-- mãos (2) e armadura (1) ao equipar, e carga = FM x 5 kg (pesos em items.properties.weight_kg; sem peso = 0).
create or replace function public.arcane_slots(p_level integer) returns integer language sql immutable as $$
  select 1 + (select count(*)::int from unnest(array[5, 13, 21]) l where l <= greatest(coalesce(p_level, 1), 1));
$$;

drop function if exists public.grant_item(uuid, uuid, integer, text);
create or replace function public.grant_item(p_char uuid, p_item uuid, p_qty integer default 1, p_note text default ''::text, p_override boolean default false)
 returns uuid language plpgsql security definer set search_path to 'public' as $function$
declare ch characters; it items; v uuid; v_n int;
begin
  select * into ch from characters where id = p_char for update;
  if not found then raise exception 'ficha_nao_encontrada'; end if;
  perform public._need_gm(ch.campaign_id);
  select * into it from items where id = p_item and (campaign_id is null or campaign_id = ch.campaign_id) and status <> 'archived';
  if not found then raise exception 'item_nao_encontrado'; end if;
  if it.kind = 'arcano' and not p_override and not exists (select 1 from character_items where character_id = p_char and item_id = p_item) then
    select count(distinct ci.item_id) into v_n from character_items ci join items i on i.id = ci.item_id where ci.character_id = p_char and i.kind = 'arcano';
    if v_n >= public.arcane_slots(ch.level) then
      raise exception 'limite_de_arcanos: a ficha já tem % de % itens arcanos (implantados contam). Confirme para passar do limite', v_n, public.arcane_slots(ch.level) using errcode = 'P0001';
    end if;
  end if;
  insert into character_items(character_id, item_id, quantity, granted_by, note) values (p_char, p_item, p_qty, auth.uid(), coalesce(p_note,'')) returning id into v;
  perform public._log(ch.campaign_id, p_char, 'conceder_item', jsonb_build_object('item', it.name, 'quantidade', p_qty, 'acima_do_limite', coalesce(p_override, false)), '{}', null);
  return v;
end $function$;

create or replace function public.set_equipped(p_char_item uuid, p_equipped boolean)
 returns void language plpgsql security definer set search_path to 'public' as $function$
declare ci character_items; ch characters; it items; v_n int;
begin
  select * into ci from character_items where id = p_char_item; if not found then raise exception 'item_nao_encontrado'; end if;
  select * into ch from characters where id = ci.character_id for update;
  perform public._need_gm(ch.campaign_id);
  select * into it from items where id = ci.item_id;
  if it.properties ? 'mechanic' then raise exception 'item_com_mecanica: use Empunhar/Largar'; end if;
  if p_equipped and not ci.equipped then
    if it.kind in ('arma', 'escudo') then
      select count(*) into v_n from character_items c2 join items i2 on i2.id = c2.item_id where c2.character_id = ch.id and c2.equipped and i2.kind in ('arma', 'escudo');
      if v_n >= 2 then raise exception 'maos_ocupadas: as duas mãos já estão ocupadas (arma ou escudo). Desequipe um item antes' using errcode = 'P0001'; end if;
    elsif it.kind = 'armadura' then
      select count(*) into v_n from character_items c2 join items i2 on i2.id = c2.item_id where c2.character_id = ch.id and c2.equipped and i2.kind = 'armadura';
      if v_n >= 1 then raise exception 'armadura_ja_equipada: só uma armadura por vez. Desequipe a atual antes' using errcode = 'P0001'; end if;
    end if;
  end if;
  update character_items set equipped = p_equipped where id = p_char_item;
  perform public._log(ch.campaign_id, ch.id, case when p_equipped then 'equipar' else 'desequipar' end, jsonb_build_object('item_id', ci.item_id), '{}', null);
end $function$;

revoke execute on function public.grant_item(uuid, uuid, integer, text, boolean) from public, anon;
revoke execute on function public.set_equipped(uuid, boolean) from public, anon;
grant execute on function public.grant_item(uuid, uuid, integer, text, boolean) to authenticated;
grant execute on function public.set_equipped(uuid, boolean) to authenticated;

-- Pesos aproximados (kg), proposta do Claude a pedido do Mestre; poções seguem o volume de sangue de unicórnio.
do $do$
begin
  perform set_config('request.jwt.claims','{"sub":"b2729a3a-03d5-4f48-80a8-4a10e261ba83","role":"authenticated"}', true);
  update public.items i set properties = coalesce(i.properties, '{}'::jsonb) || jsonb_build_object('weight_kg', w.kg)
    from (values ('Adaga', 1.0), ('Arco', 2.0), ('Lança', 2.5), ('Espada Longa', 3.0), ('Machado de Batalha', 4.0), ('Escudo', 4.0),
                 ('Couro', 5.0), ('Cota de Malha', 12.0), ('Placas', 20.0),
                 ('Poção de Vida Menor', 0.3), ('Poção de Vida Maior', 1.2), ('Poção de Mana Menor', 0.6), ('Poção de Mana Maior', 2.4)) as w(name, kg)
   where i.campaign_id is null and i.name = w.name;
end
$do$;
