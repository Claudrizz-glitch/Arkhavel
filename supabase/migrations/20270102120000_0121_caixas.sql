-- Dinheiro: caixa pessoal (ficha) e caixa comunitário (campanha). Só o Mestre altera.
-- money = {"ouro":n,"prata":n,"bronze":n,"grama":n}; zeros não são gravados.

alter table public.characters add column money jsonb not null default '{}';
alter table public.campaigns add column money jsonb not null default '{}';

create or replace function public.money_set(p_campaign uuid, p_money jsonb, p_character uuid default null)
returns void language plpgsql security definer set search_path = public as $$
declare v jsonb;
begin
  perform public._need_gm(p_campaign);
  if exists (select 1 from jsonb_each_text(coalesce(p_money, '{}')) e
             where e.key not in ('ouro','prata','bronze','grama') or e.value !~ '^\d{1,9}$') then
    raise exception 'valor_invalido' using errcode = 'P0001'; end if;
  select coalesce(jsonb_object_agg(e.key, e.value::int), '{}') into v
    from jsonb_each_text(coalesce(p_money, '{}')) e where e.value::int > 0;
  if p_character is null then
    update campaigns set money = v where id = p_campaign;
  else
    update characters set money = v, version = version + 1 where id = p_character and campaign_id = p_campaign;
    if not found then raise exception 'ficha_nao_encontrada'; end if;
  end if;
  perform public._log(p_campaign, p_character, 'caixa', jsonb_build_object('valor', v), '{}', null);
end $$;
revoke all on function public.money_set(uuid, jsonb, uuid) from public, anon;
grant execute on function public.money_set(uuid, jsonb, uuid) to authenticated;

do $mig$
declare d text; n text;
begin
  d := pg_get_viewdef('public.v_characters'::regclass);
  n := regexp_replace(d, 'c\.corpse\s+FROM', 'c.corpse, c.money FROM');
  if n = d then raise exception 'view_sem_alteracao'; end if;
  execute 'create or replace view public.v_characters with (security_invoker = true) as ' || n;

  d := pg_get_functiondef('public.fork_campaign(uuid,text)'::regprocedure);
  n := replace(d, 'calendar_config, blessing_levels)', 'calendar_config, blessing_levels, money)');
  n := replace(n, 'src.calendar_config, src.blessing_levels)', 'src.calendar_config, src.blessing_levels, src.money)');
  n := replace(n, 'backpack_kg, body, corpse)', 'backpack_kg, body, corpse, money)');
  n := replace(n, 'c.backpack_kg, c.body, c.corpse', 'c.backpack_kg, c.body, c.corpse, c.money');
  if position('src.money' in n) = 0 or position('c.money' in n) = 0 or position('corpse, money)' in n) = 0 then raise exception 'fork_sem_alteracao'; end if;
  execute n;
end $mig$;
