-- Nível 0 (os Arcanos) não tem limite de slots de feitiço nem de itens arcanos; Justiça modela também alcance e dano.
create or replace function public.spell_slots(p_level integer) returns integer language sql immutable as $$
  select case when p_level is not null and p_level <= 0 then 999
    else 2 + (select count(*)::int from unnest(array[1, 3, 5, 8, 13, 21]) l where l <= greatest(coalesce(p_level, 1), 1)) end;
$$;
create or replace function public.arcane_slots(p_level integer) returns integer language sql immutable as $$
  select case when p_level is not null and p_level <= 0 then 999
    else 1 + (select count(*)::int from unnest(array[5, 13, 21]) l where l <= greatest(coalesce(p_level, 1), 1)) end;
$$;
do $do$
begin
  perform set_config('request.jwt.claims','{"sub":"b2729a3a-03d5-4f48-80a8-4a10e261ba83","role":"authenticated"}', true);
  update public.character_spells cs set slotted = true from public.characters c
    where c.id = cs.character_id and c.level <= 0 and not cs.slotted and not public._spell_exempt(cs.spell_id, cs.note);
  update public.blessings set effect = 'Modela o feitiço, balanceando dois status diretamente proporcionais. Mana e dano: metade ou o dobro de ambos. Alcance e dano: aumentar o alcance reduz o dano 1 para 1; diminuir o alcance devolve só metade do dano, no máximo ×1,5. Alcance mínimo de 1 m e um par de ajustes por conjuração. Também conjura qualquer feitiço do arsenal fora dos slots, pagando +50% de Mana.'
    where campaign_id is null and name = 'A Justiça';
  update public.rule_topics set body_md = replace(body_md, 'Não ocupam slot: a **Ruptura**', 'Personagens de nível 0 (os Arcanos) não têm limite de slots. Não ocupam slot: a **Ruptura**') where slug = 'slots-de-feitico' and body_md not like '%nível 0%';
  update public.rule_topics set body_md = replace(body_md, 'ocupam slots.', 'ocupam slots. Personagens de nível 0 não têm limite.') where slug = 'slots-de-itens-e-carga' and body_md not like '%nível 0%';
end
$do$;
