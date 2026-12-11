-- Poção de Vida Maior cura 60 (vale 4 Menores de 15), em vez de 50.
do $do$
begin
  perform set_config('request.jwt.claims','{"sub":"b2729a3a-03d5-4f48-80a8-4a10e261ba83","role":"authenticated"}', true);
  update public.items set description = replace(description, 'Cura: 50 HP', 'Cura: 60 HP'), properties = jsonb_set(properties, '{heal}', '60')
    where name = 'Poção de Vida Maior' and campaign_id is null;
  update public.rule_topics set body_md = replace(body_md, '| Vida Maior | Cura 50 de Vida |', '| Vida Maior | Cura 60 de Vida |') where slug = 'equipamentos-e-desgaste';
end
$do$;
