-- 0040 — Rework de "A Ovelha e o Lobo" (decisões do Mestre, 2026-11-27). Diverge do doc, que mantém a versão antiga.
-- Dano crescente: cada ataque soma floor(acumulado/2) de dano verdadeiro, e TODO dano (inclusive o adicional) acumula.
-- Sanidade (1d10 rolado na mesa): ao iniciar a Caçada; +1d10 se interrompida. Sacrificar uma Marca devolve 1d10.
-- Marcas: Predação = floor(10% do último adicional) em todo ataque; Vigor = floor(10% da Vida máx. do alvo). Acumulam.
create or replace function public.wolf_action(p_char_item uuid, p_action text, p_args jsonb default '{}'::jsonb)
returns jsonb language plpgsql security definer set search_path to 'public' as $function$
declare x jsonb; s jsonb; ch uuid; camp uuid; tg jsonb; h jsonb; mk jsonb; marks jsonb; hit jsonb; res jsonb := '{}'::jsonb;
  uhp int; thp int; avg_hp int; idx int; roll int; base int; bonus int; acc int; val int; mod_id uuid;
  src constant text := 'Caçada (A Ovelha e o Lobo)';
begin
  x := public._item_ctx(p_char_item, 'ovelha_lobo'); s := x->'state'; ch := (x->>'char')::uuid; camp := (x->>'campaign')::uuid;
  marks := coalesce(s->'marks', '[]'::jsonb); h := s->'hunt';

  if p_action in ('iniciar', 'cancelar', 'sacrificar') then
    roll := (p_args->>'sanity')::int;
    if roll is null or roll < 1 or roll > 10 then raise exception 'sanidade_invalida: informe o resultado do 1d10 (1 a 10)' using errcode = 'P0001'; end if;
  end if;

  if p_action = 'ativar' then
    s := s || '{"activated": true}';
  elsif not coalesce((s->>'activated')::boolean, false) then
    raise exception 'flecha_inativa: a flecha precisa ser ativada (contrato irreversível) antes' using errcode = 'P0001';

  elsif p_action = 'marcar' then
    if h is not null then raise exception 'cacada_em_andamento'; end if;
    if p_args->>'target' is not null then
      select jsonb_build_object('id', v.id, 'name', v.name, 'hp', v.max_hp) into tg from v_characters v where v.id = (p_args->>'target')::uuid and v.campaign_id = camp and v.id <> ch;
      if tg is null then raise exception 'alvo_invalido'; end if;
    else
      if trim(coalesce(p_args->>'name', '')) = '' then raise exception 'alvo_obrigatorio: escolha uma ficha ou informe o nome do alvo' using errcode = 'P0001'; end if;
      tg := jsonb_build_object('name', trim(p_args->>'name'), 'hp', (p_args->>'hp')::int);
    end if;
    if coalesce((tg->>'hp')::int, 0) < 1 then raise exception 'dados_do_alvo: informe a Vida máxima do alvo' using errcode = 'P0001'; end if;
    s := s || jsonb_build_object('target', tg);

  elsif p_action = 'iniciar' then
    if not s ? 'target' then raise exception 'sem_marca: marque um alvo antes' using errcode = 'P0001'; end if;
    if h is not null then raise exception 'cacada_em_andamento'; end if;
    select max_hp into uhp from v_characters where id = ch;
    if uhp is null then raise exception 'raca_sem_vida'; end if;
    tg := s->'target'; thp := (tg->>'hp')::int;
    if tg->>'id' is not null then select coalesce(max_hp, thp) into thp from v_characters where id = (tg->>'id')::uuid; end if;
    avg_hp := (uhp + thp) / 2;  -- divisão inteira: arredonda para baixo
    insert into character_modifiers(character_id, source, hp_bonus, kind, char_item_id, note, created_by)
      values (ch, src, avg_hp - uhp, 'condicional', p_char_item, 'Vidas máximas somadas e divididas durante a Caçada', auth.uid());
    perform public._clamp(ch);
    if tg->>'id' is not null and exists (select 1 from characters where id = (tg->>'id')::uuid and hp_current is not null) then
      insert into character_modifiers(character_id, source, hp_bonus, kind, char_item_id, note, created_by)
        values ((tg->>'id')::uuid, src, avg_hp - thp, 'condicional', p_char_item, 'Vidas máximas somadas e divididas durante a Caçada', auth.uid());
      perform public._clamp((tg->>'id')::uuid);
    end if;
    update characters set sanity_current = greatest(0, sanity_current - roll), version = version + 1 where id = ch;
    s := s || jsonb_build_object('target', tg || jsonb_build_object('hp', thp), 'hunts', coalesce((s->>'hunts')::int, 0) + 1,
      'hunt', jsonb_build_object('avg_hp', avg_hp, 'acc', 0, 'last_bonus', 0, 'hits', '[]'::jsonb));
    res := jsonb_build_object('sanidade_perdida', roll);

  elsif p_action = 'ataque' then
    if h is null then raise exception 'sem_cacada'; end if;
    base := (p_args->>'dmg')::int;
    if base is null or base < 1 then raise exception 'dano_invalido'; end if;
    acc := (h->>'acc')::int; bonus := acc / 2;
    hit := jsonb_build_object('base', base, 'bonus', bonus, 'total', base + bonus, 'prev_bonus', (h->>'last_bonus')::int);
    s := s || jsonb_build_object('hunt', h || jsonb_build_object('acc', acc + base + bonus, 'last_bonus', bonus, 'hits', (h->'hits') || jsonb_build_array(hit)));
    res := hit;

  elsif p_action = 'desfazer' then
    if h is null or jsonb_array_length(h->'hits') = 0 then raise exception 'sem_ataque: não há ataque para desfazer' using errcode = 'P0001'; end if;
    hit := (h->'hits')->-1;
    s := s || jsonb_build_object('hunt', h || jsonb_build_object('acc', (h->>'acc')::int - (hit->>'total')::int, 'last_bonus', (hit->>'prev_bonus')::int, 'hits', (h->'hits') - (jsonb_array_length(h->'hits') - 1)));

  elsif p_action in ('matar', 'cancelar') then
    if h is null then raise exception 'sem_cacada'; end if;
    delete from character_modifiers where char_item_id = p_char_item and source = src;
    perform public._clamp(ch);
    if s->'target'->>'id' is not null then perform public._clamp((s->'target'->>'id')::uuid); end if;
    if p_action = 'matar' then
      s := s || jsonb_build_object('marks', marks || jsonb_build_array(jsonb_build_object('name', s->'target'->>'name', 'hp', (s->'target'->>'hp')::int, 'bonus', (h->>'last_bonus')::int)));
    else
      update characters set sanity_current = greatest(0, sanity_current - roll), version = version + 1 where id = ch;
      res := jsonb_build_object('sanidade_perdida', roll);
    end if;
    s := s - 'hunt' - 'target';

  elsif p_action in ('consumir', 'sacrificar') then
    idx := (p_args->>'index')::int; mk := marks->idx;
    if mk is null then raise exception 'marca_invalida'; end if;
    if p_action = 'consumir' then
      if mk->>'used' is not null then raise exception 'marca_ja_consumida: essa Marca já concede um benefício' using errcode = 'P0001'; end if;
      if p_args->>'kind' = 'vigor' then
        val := (mk->>'hp')::int / 10;
        insert into character_modifiers(character_id, source, hp_bonus, kind, note, created_by)
          values (ch, 'Vigor da Marca: ' || (mk->>'name'), val, 'manual', '10% da Vida máxima do alvo (até a Marca ser sacrificada)', auth.uid())
          returning id into mod_id;
      elsif p_args->>'kind' = 'predacao' then
        val := (mk->>'bonus')::int / 10;
      else raise exception 'tipo_invalido'; end if;
      marks := jsonb_set(marks, array[idx::text], mk || jsonb_build_object('used', p_args->>'kind', 'value', val, 'mod_id', mod_id));
      res := jsonb_build_object('beneficio', p_args->>'kind', 'valor', val);
    else
      if mk->>'mod_id' is not null then delete from character_modifiers where id = (mk->>'mod_id')::uuid and character_id = ch; perform public._clamp(ch); end if;
      marks := marks - idx;
      update characters set sanity_current = least(30, sanity_current + roll), version = version + 1 where id = ch;
      res := jsonb_build_object('sanidade_recuperada', roll);
    end if;
    s := s || jsonb_build_object('marks', marks);
  else raise exception 'acao_invalida'; end if;

  -- Predação acumulada: soma das Marcas consumidas dessa forma.
  s := s || jsonb_build_object('bonus_dmg', (select coalesce(sum((m->>'value')::int), 0) from jsonb_array_elements(coalesce(s->'marks', '[]'::jsonb)) m where m->>'used' = 'predacao'));
  update character_items set state = s where id = p_char_item;
  perform public._log(camp, ch, 'ovelha_lobo', jsonb_build_object('acao', p_action) || p_args, res, null);
  return s || jsonb_build_object('result', res);
end $function$;
