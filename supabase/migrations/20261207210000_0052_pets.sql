-- Pets: um animal do bestiário anexado a uma ficha. Dono vê; só o Mestre mexe. Regenera como a campanha.

create table public.character_pets (
  id uuid primary key default gen_random_uuid(),
  character_id uuid not null references public.characters(id) on delete cascade,
  creature_id uuid references public.creatures(id) on delete set null,
  name text not null check (length(trim(name)) > 0),
  hp_current integer not null,
  hp_max integer not null check (hp_max > 0),
  last_regen_turn bigint not null,
  created_at timestamptz not null default now()
);
create index character_pets_character on public.character_pets(character_id);
alter table public.character_pets enable row level security;
create policy pets_select on public.character_pets for select to authenticated using (public.can_view_character(character_id));
revoke all on public.character_pets from anon;
revoke insert, update, delete on public.character_pets from authenticated;
grant select on public.character_pets to authenticated;
alter publication supabase_realtime add table public.character_pets;

create or replace function public.pet_add(p_character uuid, p_creature uuid, p_name text default null)
 returns void language plpgsql security definer set search_path to 'public'
as $function$
declare ch characters; cr creatures; t bigint;
begin
  select * into ch from characters where id = p_character; if not found then raise exception 'ficha_nao_encontrada'; end if;
  perform public._need_gm(ch.campaign_id);
  select * into cr from creatures where id = p_creature and category = 'animal' and status <> 'archived'
    and (campaign_id is null or campaign_id = ch.campaign_id);
  if not found or cr.base_hp is null then raise exception 'animal_sem_vida_base'; end if;
  select current_turn into t from campaigns where id = ch.campaign_id;
  insert into character_pets(character_id, creature_id, name, hp_current, hp_max, last_regen_turn)
  values (ch.id, cr.id, coalesce(nullif(trim(p_name), ''), cr.name), cr.base_hp, cr.base_hp, t);
  perform public._log(ch.campaign_id, ch.id, 'pet_adicionado', jsonb_build_object('animal', cr.name), '{}', null);
end $function$;

-- p_delta: dano (negativo) ou cura (positivo). p_name / p_hp_max: ajustes do Mestre.
create or replace function public.pet_edit(p_id uuid, p_delta integer default 0, p_name text default null, p_hp_max integer default null)
 returns void language plpgsql security definer set search_path to 'public'
as $function$
declare p character_pets; camp uuid; t bigint; mx int; hp int;
begin
  select * into p from character_pets where id = p_id for update; if not found then raise exception 'pet_nao_encontrado'; end if;
  select campaign_id into camp from characters where id = p.character_id;
  perform public._need_gm(camp);
  if p_hp_max is not null and p_hp_max < 1 then raise exception 'vida_invalida'; end if;
  mx := coalesce(p_hp_max, p.hp_max);
  hp := greatest(0, least(mx, p.hp_current + coalesce(p_delta, 0)));
  select current_turn into t from campaigns where id = camp;
  -- quem volta de 0 recomeça a contar a regeneração de agora
  update character_pets set name = coalesce(nullif(trim(p_name), ''), name), hp_max = mx, hp_current = hp,
    last_regen_turn = case when p.hp_current = 0 and hp > 0 then t else last_regen_turn end where id = p_id;
  perform public._log(camp, p.character_id, 'pet_alterado', jsonb_build_object('pet', p.name, 'delta', coalesce(p_delta, 0), 'vida_max', mx), '{}', null);
end $function$;

create or replace function public.pet_remove(p_id uuid)
 returns void language plpgsql security definer set search_path to 'public'
as $function$
declare camp uuid;
begin
  select c.campaign_id into camp from character_pets p join characters c on c.id = p.character_id where p.id = p_id;
  if camp is null then raise exception 'pet_nao_encontrado'; end if;
  perform public._need_gm(camp);
  delete from character_pets where id = p_id;
end $function$;

revoke all on function public.pet_add(uuid, uuid, text), public.pet_edit(uuid, integer, text, integer), public.pet_remove(uuid) from public, anon;
grant execute on function public.pet_add(uuid, uuid, text), public.pet_edit(uuid, integer, text, integer), public.pet_remove(uuid) to authenticated, service_role;

create or replace function public.tg_animals_regen()
 returns trigger language plpgsql security definer set search_path to 'public'
as $function$
begin
  if new.current_turn > old.current_turn and new.regen_interval_turns > 0 then
    update encounter_animals a set
      hp_current = least(a.hp_max, a.hp_current + (((new.current_turn - a.last_regen_turn) / new.regen_interval_turns) * new.regen_hp)::int),
      last_regen_turn = a.last_regen_turn + ((new.current_turn - a.last_regen_turn) / new.regen_interval_turns) * new.regen_interval_turns
    from encounters e
    where e.id = a.encounter_id and e.campaign_id = new.id and e.status = 'ativo'
      and a.hp_current > 0 and new.current_turn - a.last_regen_turn >= new.regen_interval_turns;
    update character_pets a set
      hp_current = least(a.hp_max, a.hp_current + (((new.current_turn - a.last_regen_turn) / new.regen_interval_turns) * new.regen_hp)::int),
      last_regen_turn = a.last_regen_turn + ((new.current_turn - a.last_regen_turn) / new.regen_interval_turns) * new.regen_interval_turns
    from characters c
    where c.id = a.character_id and c.campaign_id = new.id and c.status <> 'morta'
      and a.hp_current > 0 and new.current_turn - a.last_regen_turn >= new.regen_interval_turns;
  end if;
  return new;
end $function$;

do $do$
declare d text; marca text := 'perform public._log(v, null, ''duplicar_campanha''';
begin
  d := pg_get_functiondef('public.fork_campaign'::regproc);
  if position('character_pets' in d) = 0 then
    if position(marca in d) = 0 then raise exception 'fork_campaign mudou: ajustar a migração'; end if;
    d := replace(d, marca, 'insert into character_pets (character_id, creature_id, name, hp_current, hp_max, last_regen_turn)
  select m.new_id, p.creature_id, p.name, p.hp_current, p.hp_max, p.last_regen_turn
  from character_pets p join _ch m on m.old_id = p.character_id;
  ' || marca);
    execute d;
  end if;
end $do$;

-- Mesmo cuidado nos animais do combate: curado a partir de 0, a regeneração recomeça de agora
create or replace function public.encounter_animal_hp(p_id uuid, p_delta integer)
 returns void language plpgsql security definer set search_path to 'public'
as $function$
declare a encounter_animals; camp uuid; t bigint; hp int;
begin
  select * into a from encounter_animals where id = p_id for update; if not found then raise exception 'animal_nao_encontrado'; end if;
  select campaign_id into camp from encounters where id = a.encounter_id;
  perform public._need_gm(camp);
  hp := greatest(0, least(a.hp_max, a.hp_current + p_delta));
  select current_turn into t from campaigns where id = camp;
  update encounter_animals set hp_current = hp,
    last_regen_turn = case when a.hp_current = 0 and hp > 0 then t else last_regen_turn end where id = p_id;
  perform public._log(camp, null, 'animal_em_combate', jsonb_build_object('animal', a.name, 'delta', p_delta), '{}', null);
end $function$;
