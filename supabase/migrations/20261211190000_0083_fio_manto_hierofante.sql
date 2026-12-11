-- Fio Bifurcado: acúmulos (almas humanas) divididos por 5; vão de 1 a 100.
-- Manto Espectral: Presença falsa entra como passiva no texto. Hierofante: a ordem é obrigatória, mas o afetado segue consciente.
create or replace function public.dagger_action(p_char_item uuid, p_action text, p_text text default null, p_value integer default null)
returns jsonb language plpgsql security definer set search_path to 'public' as $function$
declare x jsonb; s jsonb; souls jsonb; stacks int; nm text;
begin
  x := public._item_ctx(p_char_item, 'fio_bifurcado'); s := x->'state';
  souls := coalesce(s->'souls', '[]'::jsonb); stacks := coalesce((s->>'stacks')::int, 0);
  if p_action = 'caminho' then
    if p_text not in ('ignea', 'boreal') then raise exception 'caminho_invalido'; end if;
    if s->>'path' is distinct from p_text then stacks := 0; end if;
    s := s || jsonb_build_object('path', p_text, 'stacks', stacks);
  elsif p_action = 'alma' then
    if s->>'path' is null then raise exception 'escolha_o_caminho: defina Lâmina Ígnea ou Boreal antes' using errcode = 'P0001'; end if;
    nm := trim(coalesce(p_text, ''));
    if nm = '' then raise exception 'nome_obrigatorio: informe de quem é a alma' using errcode = 'P0001'; end if;
    if exists (select 1 from jsonb_array_elements_text(souls) e where lower(e) = lower(nm)) then raise exception 'alma_repetida: cada alma só concede 1 acúmulo na existência inteira' using errcode = 'P0001'; end if;
    s := s || jsonb_build_object('souls', souls || to_jsonb(nm), 'stacks', least(100, stacks + 1));
  elsif p_action = 'ajustar' then
    if p_value is null or p_value < 0 or p_value > 100 then raise exception 'valor_invalido: use de 0 a 100'; end if;
    s := s || jsonb_build_object('stacks', p_value);
  else raise exception 'acao_invalida'; end if;
  update character_items set state = s where id = p_char_item;
  perform public._log((x->>'campaign')::uuid, (x->>'char')::uuid, 'fio_bifurcado', jsonb_build_object('acao', p_action, 'texto', p_text, 'valor', p_value), s - 'souls', null);
  return s;
end $function$;

do $do$
begin
  perform set_config('request.jwt.claims','{"sub":"b2729a3a-03d5-4f48-80a8-4a10e261ba83","role":"authenticated"}', true);
  -- marcos do painel (properties.paths) e da tabela do texto
  update public.items set properties = jsonb_set(properties, '{paths}',
      (select jsonb_object_agg(k, (select jsonb_agg(jsonb_set(e, '{at}', to_jsonb((e->>'at')::int / 5)) order by ord) from jsonb_array_elements(v) with ordinality t(e, ord)))
         from jsonb_each(properties->'paths') j(k, v)))
    where name = 'Fio Bifurcado' and campaign_id is null;
  -- ordem importa: 50 vira 10 antes de 250 virar 50
  update public.items set description =
      replace(replace(replace(replace(replace(replace(replace(replace(description,
        '| 500 |', '| 100 |'), '| 450 |', '| 90 |'), '| 400 |', '| 80 |'), '| 350 |', '| 70 |'), '| 300 |', '| 60 |'), '| 50 |', '| 10 |'), '| 250 |', '| 50 |'), '| 5 |', '| 1 |')
    where name = 'Fio Bifurcado' and campaign_id is null;

  -- o texto do manto tem quebras de linha fixas: troca tudo a partir de "O manto não concede"
  update public.items set description = left(description, position('O manto não concede' in description) - 1) ||
$t$Presença falsa (passiva): o manto distorce a sensação da posição do usuário. Todos o percebem em um local de sua escolha, mas a sua posição verdadeira é a da sua imagem. Os dados de acerto inimigos contra ele sofrem -3.

Além da Presença falsa, o manto não concede proteção, bônus defensivo ou resistência. Seu único propósito é evitar o mundo.$t$
    where name = 'Manto Espectral' and campaign_id is null and position('O manto não concede' in description) > 0 and description not like '%Presença falsa (passiva)%';
  update public.blessings set effect = effect || ' Quem é afetado cumpre a ordem sem poder adiar ou evitar, mas segue consciente e pode fazer ações intermediárias que não interfiram na execução da ordem.'
    where name = 'O Hierofante' and campaign_id is null and effect not like '%ações intermediárias%';
end
$do$;
