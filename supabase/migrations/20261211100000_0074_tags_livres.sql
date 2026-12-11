-- Tags livres em itens e feitiços: lista de {title, color, text}. Os campos de exibição (AA, penetração, alcance, consumível)
-- de itens viram tags; as colunas continuam no banco (o painel do Mestre ainda as lê), mas saem do formulário.
alter table items add column if not exists tags jsonb not null default '[]'::jsonb;
alter table spells add column if not exists tags jsonb not null default '[]'::jsonb;

do $do$
begin
  perform set_config('request.jwt.claims','{"sub":"b2729a3a-03d5-4f48-80a8-4a10e261ba83","role":"authenticated"}', true);
  update items i set tags = (
    select coalesce(jsonb_agg(x.t order by x.ord), '[]'::jsonb) from (
      select 1 ord, jsonb_build_object('title','Arma','color','wine','text','') t where i.kind = 'arma'
      union all select 1, jsonb_build_object('title','Armadura','color','gold','text','') where i.kind = 'armadura'
      union all select 1, jsonb_build_object('title','Escudo','color','gold','text','') where i.kind = 'escudo'
      union all select 2, jsonb_build_object('title','AA','color','gold','text','×' || i.aa_multiplier::text) where coalesce(i.aa_multiplier,0) > 0
      union all select 3, jsonb_build_object('title','Penetração','color','wine','text', i.penetration::text) where coalesce(i.penetration,0) > 0
      union all select 4, jsonb_build_object('title','Alcance','color','gray','text', trim_scale(i.range_m::numeric)::text || ' m') where coalesce(i.range_m,0) > 0
      union all select 5, jsonb_build_object('title','Consumível','color','emerald','text','') where i.consumable is true
    ) x) where true;
end
$do$;
