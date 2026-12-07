-- Bestiário: "animais" separados dos profanos, com Vida base e peculiaridade; animais entram em combate sem ficha.

alter table public.creatures add column if not exists base_hp integer check (base_hp > 0);
alter table public.creatures add column if not exists peculiarity text not null default '';
alter table public.creatures drop constraint if exists creatures_category_check;
-- periculosidade é do contrato dos profanos: animal não tem
update public.creatures set category = 'animal', periculosidade = null where category = 'fauna_flora';
alter table public.creatures add constraint creatures_category_check check (category in ('animal', 'profano', 'outra'));

create table if not exists public.encounter_animals (
  id uuid primary key default gen_random_uuid(),
  encounter_id uuid not null references public.encounters(id) on delete cascade,
  creature_id uuid references public.creatures(id) on delete set null,
  name text not null,
  hp_current integer not null,
  hp_max integer not null check (hp_max > 0),
  last_regen_turn bigint not null,
  created_at timestamptz not null default now()
);
create index if not exists encounter_animals_encounter on public.encounter_animals(encounter_id);
alter table public.encounter_animals enable row level security;
-- só o Mestre lê (a Vida dos animais não vai para os jogadores); escrever, só pelas funções abaixo
create policy enc_animals_select on public.encounter_animals for select to authenticated
  using (exists (select 1 from public.encounters e where e.id = encounter_id and public.is_gm(e.campaign_id)));
revoke all on public.encounter_animals from anon;
revoke insert, update, delete on public.encounter_animals from authenticated;
grant select on public.encounter_animals to authenticated;
alter publication supabase_realtime add table public.encounter_animals;

create or replace function public.encounter_add_animal(p_encounter uuid, p_creature uuid, p_count integer default 1)
 returns void language plpgsql security definer set search_path to 'public'
as $function$
declare en encounters; cr creatures; t bigint; n int; i int;
begin
  select * into en from encounters where id = p_encounter for update; if not found then raise exception 'encontro_nao_encontrado'; end if;
  perform public._need_gm(en.campaign_id);
  if en.status <> 'ativo' then raise exception 'encontro_encerrado'; end if;
  select * into cr from creatures where id = p_creature and category = 'animal' and status <> 'archived'
    and (campaign_id is null or campaign_id = en.campaign_id);
  if not found or cr.base_hp is null then raise exception 'animal_sem_vida_base'; end if;
  if p_count is null or p_count < 1 or p_count > 20 then raise exception 'quantidade_invalida'; end if;
  select current_turn into t from campaigns where id = en.campaign_id;
  select count(*) into n from encounter_animals where encounter_id = p_encounter and creature_id = p_creature;
  for i in 1..p_count loop
    insert into encounter_animals(encounter_id, creature_id, name, hp_current, hp_max, last_regen_turn)
    values (p_encounter, cr.id, cr.name || case when n + i > 1 then ' ' || (n + i) else '' end, cr.base_hp, cr.base_hp, t);
  end loop;
end $function$;

-- p_delta negativo = dano; positivo = cura
create or replace function public.encounter_animal_hp(p_id uuid, p_delta integer)
 returns void language plpgsql security definer set search_path to 'public'
as $function$
declare a encounter_animals; camp uuid;
begin
  select * into a from encounter_animals where id = p_id for update; if not found then raise exception 'animal_nao_encontrado'; end if;
  select campaign_id into camp from encounters where id = a.encounter_id;
  perform public._need_gm(camp);
  update encounter_animals set hp_current = greatest(0, least(a.hp_max, a.hp_current + p_delta)) where id = p_id;
  perform public._log(camp, null, 'animal_em_combate', jsonb_build_object('animal', a.name, 'delta', p_delta), '{}', null);
end $function$;

create or replace function public.encounter_remove_animal(p_id uuid)
 returns void language plpgsql security definer set search_path to 'public'
as $function$
declare camp uuid;
begin
  select e.campaign_id into camp from encounter_animals a join encounters e on e.id = a.encounter_id where a.id = p_id;
  if camp is null then raise exception 'animal_nao_encontrado'; end if;
  perform public._need_gm(camp);
  delete from encounter_animals where id = p_id;
end $function$;

revoke all on function public.encounter_add_animal(uuid, uuid, integer), public.encounter_animal_hp(uuid, integer), public.encounter_remove_animal(uuid) from public, anon;
grant execute on function public.encounter_add_animal(uuid, uuid, integer), public.encounter_animal_hp(uuid, integer), public.encounter_remove_animal(uuid) to authenticated, service_role;

-- Regeneração normal da campanha quando o tempo passa (abatido, com 0, não regenera)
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
  end if;
  return new;
end $function$;
revoke all on function public.tg_animals_regen() from public, anon, authenticated;
drop trigger if exists animals_regen on public.campaigns;
create trigger animals_regen after update of current_turn on public.campaigns for each row execute function public.tg_animals_regen();

do $do$
declare d text; marca text := 'perform public._log(v, null, ''duplicar_campanha''';
begin
  d := pg_get_functiondef('public.fork_campaign'::regproc);
  if position('encounter_animals' in d) = 0 then
    if position(marca in d) = 0 then raise exception 'fork_campaign mudou: ajustar a migração'; end if;
    d := replace(d, marca, 'insert into encounter_animals (encounter_id, creature_id, name, hp_current, hp_max, last_regen_turn)
  select x.new_id, a.creature_id, a.name, a.hp_current, a.hp_max, a.last_regen_turn
  from encounter_animals a join _en x on x.old_id = a.encounter_id;
  ' || marca);
    execute d;
  end if;
end $do$;
