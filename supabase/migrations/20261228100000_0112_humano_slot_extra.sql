-- Humano: 1 slot de feitiço a mais (decisão do Mestre). Nível 0 continua sem limite.
create or replace function public.spell_slots(p_level integer, p_race text) returns integer language sql immutable as $$
  select public.spell_slots(p_level) + case when p_race = 'humano' and public.spell_slots(p_level) < 999 then 1 else 0 end;
$$;

do $do$
declare f record; d text;
begin
  for f in select oid from pg_proc where pronamespace = 'public'::regnamespace and proname in ('spell_swap', 'spell_slot_gm', 'tg_spell_autoslot') loop
    d := pg_get_functiondef(f.oid);
    d := replace(d, 'public.spell_slots(ch.level)', 'public.spell_slots(ch.level, ch.race_slug)');
    d := replace(d, 'public.spell_slots(lv)', '(select public.spell_slots(c.level, c.race_slug) from characters c where c.id = new.character_id)');
    execute d;
  end loop;
end $do$;

-- Fichas humanas ganham o slot novo com o feitiço mais antigo que estava fora (o Mestre pode trocar).
with livre as (
  select cs.character_id, cs.spell_id,
         row_number() over (partition by cs.character_id order by cs.granted_at, cs.spell_id) rn,
         public.spell_slots(c.level, c.race_slug) - public._slots_used(c.id) as vagas
    from character_spells cs join characters c on c.id = cs.character_id
   where c.race_slug = 'humano' and c.level > 0 and not cs.slotted and not public._spell_exempt(cs.spell_id, cs.note)
     and public._spell_block(c, (select s from spells s where s.id = cs.spell_id)) is null
)
update character_spells cs set slotted = true from livre l
 where cs.character_id = l.character_id and cs.spell_id = l.spell_id and l.rn <= l.vagas;
