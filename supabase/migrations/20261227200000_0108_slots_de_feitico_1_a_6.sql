-- Tabela do Mestre: 1 slot no nível 1 e +1 nos níveis 3, 5, 8, 13 e 21. Nível 0 continua sem limite.
create or replace function public.spell_slots(p_level integer) returns integer language sql immutable as $$
  select case when p_level is not null and p_level <= 0 then 999
    else (select count(*)::int from unnest(array[1, 3, 5, 8, 13, 21]) l where l <= greatest(coalesce(p_level, 1), 1)) end;
$$;

-- Fichas acima do novo limite: ficam em slot os feitiços mais antigos; o excedente volta ao arsenal.
do $do$
begin
  perform set_config('request.jwt.claims','{"sub":"b2729a3a-03d5-4f48-80a8-4a10e261ba83","role":"authenticated"}', true);
  update public.character_spells cs set slotted = false
    from (select cs2.character_id, cs2.spell_id, row_number() over (partition by cs2.character_id order by cs2.granted_at, cs2.spell_id) rn, c.level
            from public.character_spells cs2 join public.characters c on c.id = cs2.character_id
           where cs2.slotted and not public._spell_exempt(cs2.spell_id, cs2.note)) x
   where cs.character_id = x.character_id and cs.spell_id = x.spell_id and x.rn > public.spell_slots(x.level);
end
$do$;
