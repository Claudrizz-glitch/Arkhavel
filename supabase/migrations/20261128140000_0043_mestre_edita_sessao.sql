-- 0043 — Liberdade do Mestre dentro da sessão (pedido de 2026-11-28): ajustar data, hora e contador de turnos;
-- editar e excluir sessões; editar, reabrir e excluir combates. Nada aqui passa tempo nem aplica regeneração.

-- Ajusta a data e a hora atuais sem mexer no turno: só desloca o ponto de partida do calendário.
create or replace function public.set_campaign_clock(p_campaign uuid, p_year integer, p_season text, p_day integer, p_seconds integer)
returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare c campaigns; cfg jsonb; seasons jsonb; dps int; ylen int; sidx int; tidx int; start_idx bigint; sod bigint; target bigint; k bigint; abs_start bigint; yr bigint; in_year int;
begin
  perform public._need_gm(p_campaign);
  select * into c from campaigns where id = p_campaign for update;
  cfg := c.calendar_config; seasons := cfg->'seasons'; dps := (cfg->>'days_per_season')::int; ylen := jsonb_array_length(seasons) * dps;
  select (t.n - 1)::int into tidx from jsonb_array_elements_text(seasons) with ordinality as t(val, n) where t.val = p_season;
  if tidx is null then raise exception 'estacao_invalida' using errcode = 'P0001'; end if;
  if p_day is null or p_day < 1 or p_day > dps then raise exception 'dia_invalido: cada estação tem % dias', dps using errcode = 'P0001'; end if;
  if p_year is null or abs(p_year) > 1000000 then raise exception 'ano_invalido' using errcode = 'P0001'; end if;
  if p_seconds is null or p_seconds < 0 or p_seconds > 86399 then raise exception 'hora_invalida' using errcode = 'P0001'; end if;
  select (t.n - 1)::int into sidx from jsonb_array_elements_text(seasons) with ordinality as t(val, n) where t.val = cfg->'start'->>'season';
  start_idx := sidx * dps + ((cfg->'start'->>'day')::int - 1);
  -- segundos, contados do dia de início atual, em que o relógio precisa estar no turno 0
  target := ((p_year - (cfg->'start'->>'year')::bigint) * ylen + tidx * dps + (p_day - 1) - start_idx) * 86400
            + p_seconds - c.current_turn * c.turn_seconds;
  -- start_seconds_of_day nunca fica negativo: se preciso, o dia de início recua
  k := floor(target / 86400.0); sod := target - k * 86400;
  abs_start := (cfg->'start'->>'year')::bigint * ylen + start_idx + k;
  yr := floor(abs_start::numeric / ylen); in_year := (abs_start - yr * ylen)::int;
  cfg := cfg || jsonb_build_object('start', jsonb_build_object('year', yr, 'season', seasons->>(in_year / dps), 'day', in_year % dps + 1), 'start_seconds_of_day', sod);
  update campaigns set calendar_config = cfg where id = p_campaign;
  perform public._log(p_campaign, null, 'ajustar_relogio', jsonb_build_object('ano', p_year, 'estacao', p_season, 'dia', p_day, 'segundos', p_seconds), '{}', null);
  return public.calendar_date(p_campaign);
end $$;

-- Corrige o contador de turnos mostrado (relativo à sessão atual). Não mexe no calendário.
create or replace function public.set_session_turn(p_campaign uuid, p_turn integer)
returns void language plpgsql security definer set search_path to 'public' as $$
declare v uuid; t bigint;
begin
  perform public._need_gm(p_campaign);
  if p_turn is null or p_turn < 0 then raise exception 'turno_invalido' using errcode = 'P0001'; end if;
  select current_turn into t from campaigns where id = p_campaign for update;
  select id into v from sessions where campaign_id = p_campaign and started_at is not null order by number desc limit 1;
  if v is null then raise exception 'sem_sessao' using errcode = 'P0001'; end if;
  update sessions set start_turn = t - p_turn where id = v;
  perform public._log(p_campaign, null, 'ajustar_turno', jsonb_build_object('turno', p_turn), '{}', null);
end $$;

create or replace function public.session_edit(p_session uuid, p_title text, p_number integer, p_date_label text)
returns void language plpgsql security definer set search_path to 'public' as $$
declare s sessions;
begin
  select * into s from sessions where id = p_session for update; if not found then raise exception 'sessao_nao_encontrada'; end if;
  perform public._need_gm(s.campaign_id);
  if p_number is null or p_number < 1 then raise exception 'numero_invalido' using errcode = 'P0001'; end if;
  if exists (select 1 from sessions where campaign_id = s.campaign_id and number = p_number and id <> p_session) then
    raise exception 'numero_em_uso' using errcode = 'P0001'; end if;
  update sessions set title = coalesce(p_title, ''), number = case when s.started_at is null then null else p_number end,
    date_label = coalesce(p_date_label, '') where id = p_session;
end $$;

create or replace function public.session_delete(p_session uuid)
returns void language plpgsql security definer set search_path to 'public' as $$
declare s sessions;
begin
  select * into s from sessions where id = p_session for update; if not found then raise exception 'sessao_nao_encontrada'; end if;
  perform public._need_gm(s.campaign_id);
  delete from sessions where id = p_session;
  perform public._log(s.campaign_id, null, 'excluir_sessao', jsonb_build_object('sessao', s.number), '{}', null);
end $$;

-- Combate: nome, rodada, de quem é a vez e situação (reabrir). Parâmetro nulo = não muda.
create or replace function public.encounter_edit(p_encounter uuid, p_name text default null, p_round integer default null, p_position integer default null, p_status text default null)
returns void language plpgsql security definer set search_path to 'public' as $$
declare en encounters; n int;
begin
  select * into en from encounters where id = p_encounter for update; if not found then raise exception 'encontro_nao_encontrado'; end if;
  perform public._need_gm(en.campaign_id);
  select count(*) into n from encounter_participants where encounter_id = p_encounter;
  if p_round is not null and p_round < 1 then raise exception 'rodada_invalida' using errcode = 'P0001'; end if;
  if p_position is not null and (p_position < 0 or p_position >= n) then raise exception 'conflito_posicao' using errcode = 'P0001'; end if;
  if p_status is not null and p_status not in ('ativo', 'encerrado') then raise exception 'situacao_invalida' using errcode = 'P0001'; end if;
  update encounters set name = coalesce(nullif(trim(p_name), ''), name), round = coalesce(p_round, round),
    current_position = coalesce(p_position, current_position), status = coalesce(p_status, status),
    ended_at = case p_status when 'ativo' then null when 'encerrado' then coalesce(ended_at, now()) else ended_at end
    where id = p_encounter;
end $$;

create or replace function public.encounter_delete(p_encounter uuid)
returns void language plpgsql security definer set search_path to 'public' as $$
declare en encounters;
begin
  select * into en from encounters where id = p_encounter for update; if not found then raise exception 'encontro_nao_encontrado'; end if;
  perform public._need_gm(en.campaign_id);
  delete from encounters where id = p_encounter;
  perform public._log(en.campaign_id, null, 'excluir_encontro', jsonb_build_object('encontro', en.name), '{}', null);
end $$;

create or replace function public.encounter_add_participant(p_encounter uuid, p_character uuid, p_initiative integer default null, p_revealed boolean default false)
returns void language plpgsql security definer set search_path to 'public' as $$
declare en encounters; ch characters; n int;
begin
  select * into en from encounters where id = p_encounter for update; if not found then raise exception 'encontro_nao_encontrado'; end if;
  perform public._need_gm(en.campaign_id);
  select * into ch from characters where id = p_character and campaign_id = en.campaign_id;
  if not found then raise exception 'participante_fora_da_campanha'; end if;
  select count(*) into n from encounter_participants where encounter_id = p_encounter;
  insert into encounter_participants(encounter_id, character_id, display_name, initiative, position, revealed)
  values (p_encounter, ch.id, ch.name, p_initiative, n, ch.kind = 'jogador' or coalesce(p_revealed, false));
end $$;

create or replace function public.encounter_remove_participant(p_encounter uuid, p_character uuid)
returns void language plpgsql security definer set search_path to 'public' as $$
declare en encounters; pos int; n int;
begin
  select * into en from encounters where id = p_encounter for update; if not found then raise exception 'encontro_nao_encontrado'; end if;
  perform public._need_gm(en.campaign_id);
  select position into pos from encounter_participants where encounter_id = p_encounter and character_id = p_character;
  if pos is null then raise exception 'participante_fora_da_campanha'; end if;
  delete from encounter_participants where encounter_id = p_encounter and character_id = p_character;
  with o as (select id, row_number() over (order by position, id) - 1 as i from encounter_participants where encounter_id = p_encounter)
  update encounter_participants p set position = o.i from o where p.id = o.id;
  select count(*) into n from encounter_participants where encounter_id = p_encounter;
  -- a vez continua com a mesma pessoa; se ela saiu, passa para quem vinha depois
  update encounters set current_position = case
    when pos < en.current_position then en.current_position - 1
    when en.current_position >= n then 0
    else en.current_position end where id = p_encounter;
end $$;

create or replace function public.encounter_edit_participant(p_encounter uuid, p_character uuid, p_name text, p_initiative integer)
returns void language plpgsql security definer set search_path to 'public' as $$
declare en encounters;
begin
  select * into en from encounters where id = p_encounter; if not found then raise exception 'encontro_nao_encontrado'; end if;
  perform public._need_gm(en.campaign_id);
  update encounter_participants set display_name = coalesce(nullif(trim(p_name), ''), display_name), initiative = p_initiative
    where encounter_id = p_encounter and character_id = p_character;
end $$;

revoke all on function public.set_campaign_clock(uuid, integer, text, integer, integer), public.set_session_turn(uuid, integer),
  public.session_edit(uuid, text, integer, text), public.session_delete(uuid), public.encounter_edit(uuid, text, integer, integer, text),
  public.encounter_delete(uuid), public.encounter_add_participant(uuid, uuid, integer, boolean), public.encounter_remove_participant(uuid, uuid),
  public.encounter_edit_participant(uuid, uuid, text, integer) from public, anon;
grant execute on function public.set_campaign_clock(uuid, integer, text, integer, integer), public.set_session_turn(uuid, integer),
  public.session_edit(uuid, text, integer, text), public.session_delete(uuid), public.encounter_edit(uuid, text, integer, integer, text),
  public.encounter_delete(uuid), public.encounter_add_participant(uuid, uuid, integer, boolean), public.encounter_remove_participant(uuid, uuid),
  public.encounter_edit_participant(uuid, uuid, text, integer) to authenticated;

-- Cards livres da campanha (na Visão geral) ou de uma sessão (no Diário). O Mestre cria, edita e exclui;
-- os jogadores leem apenas os marcados como visíveis.
create table if not exists public.campaign_cards (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.campaigns(id) on delete cascade,
  session_id uuid references public.sessions(id) on delete cascade,
  title text not null,
  body_md text not null default '',
  visible boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists campaign_cards_campaign on public.campaign_cards (campaign_id, session_id);
alter table public.campaign_cards enable row level security;
create policy campaign_cards_select on public.campaign_cards for select to authenticated using (
  public.is_gm(campaign_id) or (visible and public.is_member(campaign_id)
    and (session_id is null or exists (select 1 from public.sessions s where s.id = session_id and s.started_at is not null))));
create policy campaign_cards_insert on public.campaign_cards for insert to authenticated with check (
  public.is_gm(campaign_id) and (session_id is null or exists (select 1 from public.sessions s where s.id = session_id and s.campaign_id = campaign_cards.campaign_id)));
create policy campaign_cards_update on public.campaign_cards for update to authenticated using (public.is_gm(campaign_id)) with check (
  public.is_gm(campaign_id) and (session_id is null or exists (select 1 from public.sessions s where s.id = session_id and s.campaign_id = campaign_cards.campaign_id)));
create policy campaign_cards_delete on public.campaign_cards for delete to authenticated using (public.is_gm(campaign_id));
revoke all on public.campaign_cards from anon;
grant select, insert, update, delete on public.campaign_cards to authenticated;
alter publication supabase_realtime add table public.campaign_cards;
