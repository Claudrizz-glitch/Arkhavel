-- Peso da mochila livre (digitado pelo Mestre), pesos dos itens e bioma Ilha das Dunas.

alter table public.characters add column backpack_kg numeric not null default 0 check (backpack_kg >= 0);

do $mig$
declare d text; n text;
begin
  d := pg_get_viewdef('public.v_characters'::regclass);
  n := regexp_replace(d, 'c\.player_template\s+FROM', 'c.player_template, c.backpack_kg FROM');
  if n = d then raise exception 'view_sem_alteracao'; end if;
  execute 'create or replace view public.v_characters with (security_invoker = true) as ' || n;

  d := pg_get_functiondef('public.gm_edit_sheet(uuid,jsonb)'::regprocedure);
  n := replace(d, 'version = version + 1', 'backpack_kg = coalesce((p_fields->>''backpack_kg'')::numeric, backpack_kg),' || E'\n    version = version + 1');
  if n = d then raise exception 'gm_edit_sheet_sem_alteracao'; end if;
  execute n;

  select pg_get_functiondef(oid) into d from pg_proc where proname = '_restore_row' and pronamespace = 'public'::regnamespace;
  n := replace(d, 'inventory_text = r.inventory_text,', 'inventory_text = r.inventory_text, backpack_kg = coalesce(r.backpack_kg, c.backpack_kg),');
  if n = d then raise exception 'restore_sem_alteracao'; end if;
  execute n;

  select pg_get_functiondef(oid) into d from pg_proc where proname = 'fork_campaign' and pronamespace = 'public'::regnamespace;
  n := replace(replace(d, 'player_template, creature_id)', 'player_template, creature_id, backpack_kg)'),
               'c.player_template, c.creature_id', 'c.player_template, c.creature_id, c.backpack_kg');
  if position('c.creature_id, c.backpack_kg' in n) = 0 or position('creature_id, backpack_kg)' in n) = 0 then raise exception 'fork_sem_alteracao'; end if;
  execute n;
end $mig$;

-- Pesos (kg) dos itens cadastrados
update public.items i set properties = coalesce(i.properties, '{}'::jsonb) || jsonb_build_object('weight_kg', w.kg)
from (values
  ('Adaga', 1), ('Arco', 2.5), ('Lança', 3.5), ('Espada Longa', 4), ('Machado de Batalha', 8), ('Escudo', 6),
  ('Couro', 7), ('Cota de Malha', 15), ('Placas', 25),
  ('A Ovelha e o Lobo', 0.2), ('Baralho Arcano', 0.3), ('Baú de Mirral', 10), ('Coração Rubro', 0), ('Elmo Imortal', 3),
  ('Engano de Ouro', 0), ('Espada Carmesim', 4), ('Estigma do Sem-Pele', 0), ('Filho do Sol', 14), ('Fio Bifurcado', 1),
  ('Garra Difusa', 0.1), ('Hermes de Cristal', 2), ('Manto Espectral', 2), ('Máscara da Mentira', 0.5),
  ('Olho de Cobra', 0), ('Orbe de Selamento', 1), ('Roda de Seis', 3), ('Semente da Natureza', 0.5)
) as w(name, kg)
where i.name = w.name and i.campaign_id is null;

-- A tabela de Regras passa a listar só o que não é item cadastrado
update public.rule_topics set body_md = left(body_md, position('| Item comum | Peso (kg) |' in body_md) - 1) ||
'O peso dos itens cadastrados já está em cada item. Para o que vai na mochila livre, use como referência:

| Item comum | Peso (kg) |
|---|---|
| Corda de 10 m | 3 |
| Saco de dormir | 3 |
| Barraca | 6 |
| Panela | 1,5 |
| Odre cheio | 2 |
| Ração de 1 dia | 1 |
| Kit de cura | 1,5 |
| Tocha | 0,5 |
| Lampião com óleo | 2 |
| Pá | 2,5 |
| Pé de cabra | 3 |
| 100 moedas | 1 |', updated_at = now()
where slug = 'slots-de-itens-e-carga' and position('| Item comum | Peso (kg) |' in body_md) > 0;

-- Bioma Ilha das Dunas
insert into public.regions (name, kind, description, source, status) values ('Ilha das Dunas', 'bioma',
'Ilha das Dunas - Ilha desértica ao largo do continente. Dunas extensas, poucos oásis, dias
de calor intenso e noites frias.

Flora – Tamareiras nos oásis, cactos, arbustos espinhosos e gramíneas de duna.

Fauna – Habitada por camelos, órix, fenecos, lagartos, abutres, serpentes e escorpiões.', 'official', 'published');

insert into public.creatures (name, category, base_hp, damage, peculiarity, description, region_id, source, status)
select v.name, 'animal', v.hp, v.dmg, v.pec, 'Fauna de: Ilha das Dunas.', r.id, 'official', 'published'
from (values
  ('Camelo', 60, 'Coice 1d8.', 'Aguenta dias sem água; leva carga pelo deserto.'),
  ('Órix', 35, 'Chifres 1d8.', 'Investe quando encurralado.'),
  ('Feneco', 8, 'Mordida 1d4.', 'Ouve presas sob a areia.'),
  ('Lagarto-das-dunas', 10, 'Mordida 1d4.', 'Enterra-se na areia para fugir.'),
  ('Abutre', 14, 'Bicada 1d4.', 'Ronda feridos e mortos.')
) as v(name, hp, dmg, pec) cross join public.regions r
where r.name = 'Ilha das Dunas';

insert into public.creature_regions (creature_id, region_id)
select c.id, r.id from public.creatures c cross join public.regions r
where r.name = 'Ilha das Dunas' and c.campaign_id is null
  and c.name in ('Camelo', 'Órix', 'Feneco', 'Lagarto-das-dunas', 'Abutre', 'Serpente', 'Escorpião', 'Verme-Colosso')
on conflict do nothing;

update public.creatures set description = rtrim(description, '.') || ', Ilha das Dunas.'
where name in ('Serpente', 'Escorpião') and campaign_id is null and description like 'Fauna de:%';
