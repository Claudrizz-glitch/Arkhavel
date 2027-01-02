-- Mochila única: itens catalogados (character_items) + itens soltos com nome, quantidade e peso por unidade.
-- Os textos antigos do inventário viram itens soltos (inventory_text é mantido no banco).

alter table public.characters add column loose_items jsonb not null default '[]';

create or replace function public.loose_item(p_char uuid, p_op text, p_id text default null, p_name text default null,
                                             p_qty int default null, p_kg numeric default null)
returns void language plpgsql security definer set search_path = public as $$
declare ch characters; v_gm boolean; v jsonb;
begin
  if auth.uid() is null then raise exception 'nao_autenticado' using errcode = '28000'; end if;
  select * into ch from characters where id = p_char for update;
  if not found then raise exception 'ficha_nao_encontrada'; end if;
  v_gm := exists (select 1 from campaign_members where campaign_id = ch.campaign_id and user_id = auth.uid() and role = 'mestre');
  if not v_gm then
    if ch.kind <> 'jogador' or ch.owner_id <> auth.uid() then raise exception 'sem_permissao' using errcode = '42501'; end if;
    if ch.status = 'morta' then raise exception 'ficha_morta'; end if;
  end if;
  if p_op in ('add', 'set') and (length(trim(coalesce(p_name, ''))) not between 1 and 200
       or coalesce(p_qty, 1) not between 1 and 100000 or coalesce(p_kg, 0) not between 0 and 100000) then
    raise exception 'valor_invalido' using errcode = 'P0001'; end if;
  if p_op = 'add' then
    v := ch.loose_items || jsonb_build_array(jsonb_build_object('id', gen_random_uuid(), 'nome', trim(p_name),
           'qtd', coalesce(p_qty, 1), 'kg', case when v_gm then coalesce(p_kg, 0) else 0 end));
  elsif p_op = 'set' then
    select coalesce(jsonb_agg(case when e->>'id' = p_id then e || jsonb_build_object('nome', trim(p_name), 'qtd', coalesce(p_qty, 1),
             'kg', case when v_gm then to_jsonb(coalesce(p_kg, 0)) else e->'kg' end) else e end order by n), '[]')
      into v from jsonb_array_elements(ch.loose_items) with ordinality as t(e, n);
  elsif p_op = 'remove' then
    select coalesce(jsonb_agg(e order by n), '[]') into v
      from jsonb_array_elements(ch.loose_items) with ordinality as t(e, n) where e->>'id' <> p_id;
  else
    raise exception 'valor_invalido' using errcode = 'P0001';
  end if;
  update characters set loose_items = v, version = version + 1 where id = p_char;
end $$;
revoke all on function public.loose_item(uuid, text, text, text, int, numeric) from public, anon;
grant execute on function public.loose_item(uuid, text, text, text, int, numeric) to authenticated;

update public.characters c set loose_items = s.v
from (select ch.id, jsonb_agg(jsonb_build_object('id', gen_random_uuid(), 'nome', t.nome, 'qtd', 1, 'kg', 0) order by t.n) v
      from public.characters ch
      cross join lateral (select trim(regexp_replace(l, '^\s*-\s*', '')) nome, n
                          from regexp_split_to_table(ch.inventory_text, E'\n') with ordinality as x(l, n)) t
      where t.nome <> '' group by ch.id) s
where c.id = s.id;

do $mig$
declare d text; n text;
begin
  d := pg_get_viewdef('public.v_characters'::regclass);
  n := regexp_replace(d, 'c\.money\s+FROM', 'c.money, c.loose_items FROM');
  if n = d then raise exception 'view_sem_alteracao'; end if;
  execute 'create or replace view public.v_characters with (security_invoker = true) as ' || n;

  d := pg_get_functiondef('public.fork_campaign(uuid,text)'::regprocedure);
  n := replace(d, 'body, corpse, money)', 'body, corpse, money, loose_items)');
  n := replace(n, 'c.body, c.corpse, c.money', 'c.body, c.corpse, c.money, c.loose_items');
  if position('c.loose_items' in n) = 0 or position('money, loose_items)' in n) = 0 then raise exception 'fork_sem_alteracao'; end if;
  execute n;

  select pg_get_functiondef(oid) into d from pg_proc where proname = '_restore_row' and pronamespace = 'public'::regnamespace;
  n := replace(d, 'inventory_text = r.inventory_text,', 'inventory_text = r.inventory_text, loose_items = coalesce(r.loose_items, c.loose_items),');
  if n = d then raise exception 'restore_sem_alteracao'; end if;
  execute n;
end $mig$;
