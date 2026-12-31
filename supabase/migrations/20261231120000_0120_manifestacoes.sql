-- Uma manifestação (spells.parent_id) faz parte de outro feitiço: vem junto com ele na ficha, não ocupa slot próprio
-- e usa o símbolo dele. Chamado é uma manifestação de Lealdade.
alter table public.spells add column if not exists parent_id uuid references public.spells(id) on delete cascade;

update public.spells c set parent_id = p.id, sigil = null
  from public.spells p
 where c.name = 'Chamado' and p.name = 'Lealdade' and c.campaign_id is null and p.campaign_id is null;

delete from public.character_spells where spell_id in (select id from public.spells where parent_id is not null);

-- Conjurar uma manifestação exige ter o feitiço principal (e o slot dele).
do $mig$
declare d text := pg_get_functiondef('public.cast_spell'::regproc);
  pairs text[][] := array[
    ['where character_id = p_character and spell_id = p_spell) then', 'where character_id = p_character and spell_id = coalesce(sp.parent_id, p_spell)) then'],
    ['public._spell_in_slot(p_character, p_spell)', 'public._spell_in_slot(p_character, coalesce(sp.parent_id, p_spell))']];
  i int;
begin
  for i in 1 .. array_length(pairs, 1) loop
    if position(pairs[i][1] in d) = 0 then raise exception 'trecho_nao_encontrado: %', pairs[i][1]; end if;
    d := replace(d, pairs[i][1], pairs[i][2]);
  end loop;
  execute d;
end $mig$;
