-- Definições de tags (por página): tag pai (subtags), se entra nos filtros e cor padrão. Dano e mitigação de itens viram tags;
-- o formulário continua preenchendo damage_dice_* e mitigation_dice_* a partir delas (weapon_hit e defense_wear usam as colunas).
create table if not exists public.tag_defs (
  scope text not null check (scope in ('itens','feiticos')),
  title text not null,
  parent text,
  in_filter boolean not null default true,
  color text not null default 'gray',
  sort_order int not null default 0,
  updated_at timestamptz not null default now(),
  primary key (scope, title),
  check (parent is null or parent <> title)
);
alter table public.tag_defs enable row level security;
revoke all on public.tag_defs from anon, authenticated;
grant select on public.tag_defs to anon, authenticated;
grant insert, update, delete on public.tag_defs to authenticated;
create policy tag_defs_sel on public.tag_defs for select to anon, authenticated using (true);
create policy tag_defs_ins on public.tag_defs for insert to authenticated with check (public.is_master());
create policy tag_defs_upd on public.tag_defs for update to authenticated using (public.is_master()) with check (public.is_master());
create policy tag_defs_del on public.tag_defs for delete to authenticated using (public.is_master());
create trigger touch_tag_defs before update on public.tag_defs for each row execute function public.tg_touch();

insert into public.tag_defs(scope, title, in_filter, color, sort_order) values
  ('itens','Arma',true,'wine',1), ('itens','Armadura',true,'gold',2), ('itens','Escudo',true,'gold',3), ('itens','Consumível',true,'emerald',4),
  ('itens','Dano',false,'wine',5), ('itens','Mitigação',false,'gray',6), ('itens','AA',false,'gold',7), ('itens','Penetração',false,'wine',8), ('itens','Alcance',false,'gray',9)
on conflict do nothing;

do $do$
begin
  perform set_config('request.jwt.claims','{"sub":"b2729a3a-03d5-4f48-80a8-4a10e261ba83","role":"authenticated"}', true);
  update items i set tags = (
    select coalesce(jsonb_agg(x.t order by x.ord), '[]'::jsonb) from (
      select 1 ord, jsonb_build_object('title','Dano','color','wine','text', i.damage_dice_count || 'd' || i.damage_dice_sides) t where i.damage_dice_count is not null and i.damage_dice_sides is not null
      union all select 2, jsonb_build_object('title','Mitigação','color','gray','text', i.mitigation_dice_count || 'd' || i.mitigation_dice_sides) where i.mitigation_dice_count is not null and i.mitigation_dice_sides is not null
    ) x) || i.tags
  where i.damage_dice_count is not null or i.mitigation_dice_count is not null;
end
$do$;
