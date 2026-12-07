-- Profanos também podem ser pets. Pet profano tem nível e segue a tabela do Profano (Vida máx. só muda pelo nível).

alter table public.character_pets add column if not exists level integer check (level between 1 and 21);

drop function if exists public.pet_add(uuid, uuid, text);
drop function if exists public.pet_edit(uuid, integer, text, integer);

-- p_level: só para profano (padrão 1). Animal usa a Vida base.
create or replace function public.pet_add(p_character uuid, p_creature uuid, p_name text default null, p_level integer default null)
 returns void language plpgsql security definer set search_path to 'public'
as $function$
declare ch characters; cr creatures; t bigint; lv int; hp int;
begin
  select * into ch from characters where id = p_character; if not found then raise exception 'ficha_nao_encontrada'; end if;
  perform public._need_gm(ch.campaign_id);
  select * into cr from creatures where id = p_creature and category in ('animal', 'profano') and status <> 'archived'
    and (campaign_id is null or campaign_id = ch.campaign_id);
  if not found then raise exception 'animal_nao_encontrado'; end if;
  if cr.category = 'profano' then
    lv := coalesce(p_level, 1);
    select max_hp into hp from progression_rows where table_slug = 'profano' and level = lv and level between 1 and 21;
    if hp is null then raise exception 'nivel_invalido'; end if;
  else
    hp := cr.base_hp;
    if hp is null then raise exception 'animal_sem_vida_base'; end if;
  end if;
  select current_turn into t from campaigns where id = ch.campaign_id;
  insert into character_pets(character_id, creature_id, name, level, hp_current, hp_max, last_regen_turn)
  values (ch.id, cr.id, coalesce(nullif(trim(p_name), ''), cr.name), lv, hp, hp, t);
  perform public._log(ch.campaign_id, ch.id, 'pet_adicionado', jsonb_build_object('animal', cr.name), '{}', null);
end $function$;

-- p_delta: dano (negativo) ou cura (positivo). p_hp_max: só animal. p_level: só profano.
create or replace function public.pet_edit(p_id uuid, p_delta integer default 0, p_name text default null, p_hp_max integer default null, p_level integer default null)
 returns void language plpgsql security definer set search_path to 'public'
as $function$
declare p character_pets; camp uuid; t bigint; mx int; hp int;
begin
  select * into p from character_pets where id = p_id for update; if not found then raise exception 'pet_nao_encontrado'; end if;
  select campaign_id into camp from characters where id = p.character_id;
  perform public._need_gm(camp);
  if p_hp_max is not null and (p_hp_max < 1 or p.level is not null) then raise exception 'vida_invalida'; end if;
  mx := coalesce(p_hp_max, p.hp_max);
  hp := p.hp_current;
  if p_level is not null then
    if p.level is null then raise exception 'nivel_invalido'; end if;
    select max_hp into mx from progression_rows where table_slug = 'profano' and level = p_level and level between 1 and 21;
    if mx is null then raise exception 'nivel_invalido'; end if;
    if hp = p.hp_max then hp := mx; end if; -- estava inteiro: continua inteiro
  end if;
  hp := greatest(0, least(mx, hp + coalesce(p_delta, 0)));
  select current_turn into t from campaigns where id = camp;
  -- quem volta de 0 recomeça a contar a regeneração de agora
  update character_pets set name = coalesce(nullif(trim(p_name), ''), name), level = coalesce(p_level, level), hp_max = mx, hp_current = hp,
    last_regen_turn = case when p.hp_current = 0 and hp > 0 then t else last_regen_turn end where id = p_id;
  perform public._log(camp, p.character_id, 'pet_alterado', jsonb_build_object('pet', p.name, 'delta', coalesce(p_delta, 0), 'vida_max', mx), '{}', null);
end $function$;

revoke all on function public.pet_add(uuid, uuid, text, integer), public.pet_edit(uuid, integer, text, integer, integer) from public, anon;
grant execute on function public.pet_add(uuid, uuid, text, integer), public.pet_edit(uuid, integer, text, integer, integer) to authenticated, service_role;

do $do$
declare d text;
begin
  d := pg_get_functiondef('public.fork_campaign'::regproc);
  if position('p.name, p.level,' in d) = 0 then
    if position('creature_id, name, hp_current, hp_max, last_regen_turn)
  select m.new_id, p.creature_id, p.name, p.hp_current' in d) = 0 then raise exception 'fork_campaign mudou: ajustar a migração'; end if;
    d := replace(d, 'creature_id, name, hp_current, hp_max, last_regen_turn)
  select m.new_id, p.creature_id, p.name, p.hp_current', 'creature_id, name, level, hp_current, hp_max, last_regen_turn)
  select m.new_id, p.creature_id, p.name, p.level, p.hp_current');
    execute d;
  end if;
end $do$;
