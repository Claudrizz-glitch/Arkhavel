-- Dano por parte do corpo. body: dano acumulado em cada parte e, em "sev", as partes decepadas.
-- corpse: cadáver controlado (Colheita Sombria): nome, V, dano e sev.
alter table public.characters add column if not exists body jsonb not null default '{}'::jsonb;
alter table public.characters add column if not exists corpse jsonb;

do $$ declare d text; begin
  d := rtrim(pg_get_viewdef('public.v_characters'::regclass), E'; \n');
  d := replace(d, 'c.backpack_kg' || chr(10) || '   FROM', 'c.backpack_kg,' || chr(10) || '    c.body,' || chr(10) || '    c.corpse' || chr(10) || '   FROM');
  if position('c.corpse' in d) = 0 then raise exception 'view nao alterada'; end if;
  execute 'create or replace view public.v_characters with (security_invoker=true) as ' || d;

  d := pg_get_functiondef('public.fork_campaign'::regproc);
  d := replace(d, 'creature_id, backpack_kg)', 'creature_id, backpack_kg, body, corpse)');
  d := replace(d, 'c.creature_id, c.backpack_kg', 'c.creature_id, c.backpack_kg, c.body, c.corpse');
  if position('c.body, c.corpse' in d) = 0 then raise exception 'fork nao alterado'; end if;
  execute d;

  d := pg_get_functiondef('public._restore_row'::regproc);
  d := replace(d, 'version = c.version + 1', 'body = coalesce(r.body, c.body), corpse = r.corpse, version = c.version + 1');
  execute d;
end $$;

create or replace function public._part_frac(p_part text) returns numeric language sql immutable as $$
  select case p_part when 'cabeca' then 0.5 when 'tronco' then 1.0 when 'braco_e' then 0.3 when 'braco_d' then 0.3
    when 'perna_e' then 0.4 when 'perna_d' then 0.4 when 'mao_e' then 0.15 when 'mao_d' then 0.15 when 'pe_e' then 0.15 when 'pe_d' then 0.15 end $$;

-- Cura recupera as partes junto com a Vida (a mais ferida primeiro); decepada não volta.
create or replace function public._heal_parts() returns trigger language plpgsql set search_path to 'public' as $$
declare gain int := 0; k text; v int; d int;
begin
  if new.body is distinct from old.body or new.body = '{}'::jsonb then return new; end if;
  if new.hp_current is not null then gain := new.hp_current - coalesce(old.hp_current, new.hp_current);
  elsif exists (select 1 from races where slug = new.race_slug and mana_is_life) then gain := coalesce(new.mana_current - old.mana_current, 0); end if;
  if gain <= 0 then return new; end if;
  for k, v in select key, value::int from jsonb_each_text(new.body) where key <> 'sev' order by value::int desc loop
    exit when gain <= 0;
    continue when coalesce(new.body->'sev', '[]'::jsonb) ? k;
    d := least(v, gain); gain := gain - d;
    if v - d = 0 then new.body := new.body - k; else new.body := jsonb_set(new.body, array[k], to_jsonb(v - d)); end if;
  end loop;
  return new;
end $$;
drop trigger if exists heal_parts on public.characters;
create trigger heal_parts before update of hp_current, mana_current on public.characters for each row execute function public._heal_parts();

create or replace function public.part_damage(p_character uuid, p_part text, p_amount integer, p_kind text default 'fisico', p_cut boolean default false, p_key text default null)
returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare ch characters; r races; vmax int; cap int; had int; inn int; pool int; after int; sev boolean := false;
  target jsonb; frac numeric; grade int; res jsonb; prev jsonb; limb boolean; use_mana boolean;
begin
  select * into ch from characters where id = p_character for update;
  if not found then raise exception 'ficha_nao_encontrada'; end if;
  perform public._need_gm(ch.campaign_id);
  if p_key is not null then prev := public._idem(ch.campaign_id, p_key); if prev is not null then return prev || '{"replayed":true}'; end if; end if;
  if p_amount is null or p_amount <= 0 then raise exception 'dano_invalido'; end if;
  if p_kind not in ('fisico','magico') then raise exception 'tipo_de_dano_invalido'; end if;
  if ch.status = 'morta' then raise exception 'ficha_morta'; end if;
  if public._part_frac(p_part) is null then raise exception 'parte_invalida'; end if;
  limb := p_part not in ('cabeca','tronco');
  r := public._race_of(ch);
  use_mana := ch.hp_current is null and r.mana_is_life;
  pool := case when use_mana then ch.mana_current else ch.hp_current end;
  if pool is null then raise exception 'raca_sem_vida'; end if;

  if ch.corpse is not null and p_part = 'cabeca' then
    -- abóbora: dano físico não a atinge; mágico tira a Vida de quem controla
    inn := case when p_kind = 'magico' then least(p_amount, pool) else 0 end;
    update characters set hp_current = hp_current - inn, version = version + 1 where id = p_character;
    res := jsonb_build_object('part', p_part, 'corpse', true, 'pumpkin', true, 'applied', inn, 'hp_before', pool, 'hp_after', pool - inn);
  else
    if ch.corpse is not null then target := coalesce(ch.corpse->'dano', '{}'::jsonb); vmax := (ch.corpse->>'v')::int;
    else target := ch.body; select case when use_mana then max_mana else max_hp end into vmax from v_characters where id = p_character; end if;
    cap := greatest(1, floor(vmax * public._part_frac(p_part))::int);
    had := coalesce((target->>p_part)::int, 0);
    if coalesce(target->'sev', '[]'::jsonb) ? p_part then raise exception 'parte_decepada: essa parte já foi decepada' using errcode = 'P0001'; end if;
    inn := greatest(0, least(p_amount, cap - had));
    sev := p_cut and limb and p_amount >= 2 * cap;
    if ch.corpse is null then inn := least(inn, pool); end if;
    target := jsonb_set(target, array[p_part], to_jsonb(case when sev then cap else had + inn end));
    if sev then target := jsonb_set(target, '{sev}', coalesce(target->'sev', '[]'::jsonb) || to_jsonb(p_part)); end if;

    if ch.corpse is not null then
      if p_part = 'tronco' and had + inn >= cap then
        update characters set corpse = null, version = version + 1 where id = p_character;
        res := jsonb_build_object('part', p_part, 'corpse', true, 'applied', inn, 'capacity', cap, 'disconnected', true);
      else
        update characters set corpse = jsonb_set(corpse, '{dano}', target), version = version + 1 where id = p_character;
        res := jsonb_build_object('part', p_part, 'corpse', true, 'applied', inn, 'capacity', cap, 'left', case when sev then 0 else cap - had - inn end, 'severed', sev);
      end if;
    else
      after := pool - inn;
      if p_part = 'cabeca' and had + inn >= cap then after := 0; end if;
      if use_mana then update characters set body = target, mana_current = after, version = version + 1 where id = p_character;
      else update characters set body = target, hp_current = after, version = version + 1 where id = p_character; end if;
      if p_cut and (inn > 0 or sev) then
        frac := least(p_amount, cap)::numeric / cap;
        grade := case when sev then 6
          when limb then case when frac <= 0.25 then 1 when frac <= 0.5 then 2 when frac <= 0.75 then 3 else 4 end
          else case when frac <= 0.25 then 2 when frac <= 0.5 then 3 when frac <= 0.75 then 5 else 6 end end;
      end if;
      res := jsonb_build_object('part', p_part, 'applied', inn, 'capacity', cap, 'left', case when sev then 0 else cap - had - inn end,
        'severed', sev, 'grade', grade, 'hp_before', pool, 'hp_after', after, 'dead', after = 0);
    end if;
  end if;
  perform public._log(ch.campaign_id, p_character, 'dano', jsonb_build_object('quantidade', p_amount, 'tipo', p_kind, 'parte', p_part), res, p_key);
  return res;
end $$;

-- Cadáver controlado: p_race nulo desconecta.
create or replace function public.corpse_set(p_character uuid, p_race text default null, p_level integer default null, p_name text default '')
returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare ch characters; vmax int; body_new jsonb;
begin
  select * into ch from characters where id = p_character for update;
  if not found then raise exception 'ficha_nao_encontrada'; end if;
  perform public._need_gm(ch.campaign_id);
  if p_race is not null then
    select max_hp into vmax from progression_rows where table_slug = p_race and level = p_level;
    if vmax is null then raise exception 'cadaver_invalido: raça e nível sem Vida' using errcode = 'P0001'; end if;
    body_new := jsonb_build_object('nome', coalesce(p_name, ''), 'v', vmax, 'dano', '{}'::jsonb);
  end if;
  update characters set corpse = body_new, version = version + 1 where id = p_character;
  perform public._log(ch.campaign_id, p_character, 'cadaver', jsonb_build_object('raca', p_race, 'nivel', p_level), coalesce(body_new, '{}'::jsonb), null);
  return coalesce(body_new, '{}'::jsonb);
end $$;

-- Mestre: recompõe o corpo (correção de engano ou membro restituído).
create or replace function public.body_reset(p_character uuid) returns void language plpgsql security definer set search_path to 'public' as $$
declare ch characters;
begin
  select * into ch from characters where id = p_character for update;
  if not found then raise exception 'ficha_nao_encontrada'; end if;
  perform public._need_gm(ch.campaign_id);
  update characters set body = '{}'::jsonb, version = version + 1 where id = p_character;
end $$;

revoke all on function public.part_damage(uuid,text,integer,text,boolean,text), public.corpse_set(uuid,text,integer,text), public.body_reset(uuid) from public, anon;
grant execute on function public.part_damage(uuid,text,integer,text,boolean,text), public.corpse_set(uuid,text,integer,text), public.body_reset(uuid) to authenticated;
