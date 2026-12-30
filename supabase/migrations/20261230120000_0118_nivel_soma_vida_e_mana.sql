-- Subir de nível soma na hora o ganho de Vida e Mana máximas ao valor atual; descer tira.
create or replace function public._level_max(c public.characters, p_level int, out hp int, out mana int)
language sql stable set search_path = public as $$
  select case when pr.max_hp is null then null else greatest(1, round(pr.max_hp * m.mult * z.f)::int + m.bonus) end,
         pr.max_mana * z.f
  from (select case when p_level = 0 then 2 else 1 end as f) z
  join progression_rows pr on pr.table_slug = c.progression_slug and pr.level = case when p_level = 0 then 21 else p_level end
  cross join lateral (select coalesce(exp(sum(ln(hp_multiplier))), 1)::numeric as mult, coalesce(sum(hp_bonus), 0)::int as bonus
                      from character_modifiers where character_id = c.id and active) m
$$;

create or replace function public._level_bonus() returns trigger
language plpgsql security definer set search_path = public as $$
declare o record; n record; hp int := new.hp_current; mana int := new.mana_current;
begin
  if new.status = 'morta' or new.progression_slug is distinct from old.progression_slug then return null; end if;
  select * into o from public._level_max(new, old.level);
  select * into n from public._level_max(new, new.level);
  if hp is not null and o.hp is not null and n.hp is not null then
    hp := least(n.hp, greatest(least(hp, 1), hp + n.hp - o.hp)); end if;
  if mana is not null and o.mana is not null and n.mana is not null then
    mana := least(n.mana, greatest(0, mana + n.mana - o.mana)); end if;
  if hp is distinct from new.hp_current or mana is distinct from new.mana_current then
    -- o ganho de nível não é cura: as partes feridas continuam feridas
    perform set_config('arkhavel.nivel', '1', true);
    update characters set hp_current = hp, mana_current = mana where id = new.id;
    perform set_config('arkhavel.nivel', '', true);
  end if;
  return null;
end $$;

drop trigger if exists level_bonus on public.characters;
create trigger level_bonus after update of level on public.characters for each row when (old.level is distinct from new.level) execute function public._level_bonus();

do $mig$
declare d text := pg_get_functiondef('public._heal_parts()'::regprocedure); a text := 'if new.body is distinct from old.body';
begin
  if position(a in d) = 0 then raise exception 'trecho_nao_encontrado'; end if;
  execute replace(d, a, 'if current_setting(''arkhavel.nivel'', true) = ''1'' then return new; end if;
  ' || a);
end $mig$;

revoke execute on function public._level_max(public.characters, int) from public, anon, authenticated;
revoke execute on function public._level_bonus() from public, anon, authenticated;
