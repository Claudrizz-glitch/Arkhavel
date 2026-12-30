-- Colheita Sombria: a Vida do portador está só na abóbora. Do tronco para baixo o dano conta apenas o desgaste
-- do corpo (o próprio ou o cadáver assumido): não tira Vida nem sangra.
do $mig$
declare d text := pg_get_functiondef('public.part_damage(uuid,text,integer,text,boolean,text)'::regprocedure);
  pairs text[][] := array[
    ['use_mana boolean;', 'use_mana boolean; harvest boolean;'],
    ['r := public._race_of(ch);', 'r := public._race_of(ch);
  harvest := exists (select 1 from character_contracts where character_id = p_character and name = ''Colheita Sombria'');'],
    ['if ch.corpse is not null and p_part = ''cabeca'' then', 'if (ch.corpse is not null or harvest) and p_part = ''cabeca'' then'],
    ['if ch.corpse is null then inn := least(inn, pool); end if;', 'if ch.corpse is null and not harvest then inn := least(inn, pool); end if;'],
    ['after := pool - inn;', 'after := case when harvest then pool else pool - inn end;'],
    ['if p_cut and (inn > 0 or sev) then', 'if p_cut and (inn > 0 or sev) and not harvest then']];
  i int;
begin
  for i in 1 .. array_length(pairs, 1) loop
    if position(pairs[i][1] in d) = 0 then raise exception 'trecho_nao_encontrado: %', pairs[i][1]; end if;
    d := replace(d, pairs[i][1], pairs[i][2]);
  end loop;
  execute d;
end $mig$;
