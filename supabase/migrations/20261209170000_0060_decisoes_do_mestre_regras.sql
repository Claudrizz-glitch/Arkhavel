-- 0060 — Decisões do Mestre (2026-12-09) depois da caça a exploits.
-- Salto de Fé com teste de resistência (proposta a validar), A Estrela (custo base), Eremita (efeitos em geral), Orbe (uma liberação por vez),
-- Sopro Curativo (cauterização), Transformação Total (status do animal; dano de morte desfaz), Granada 1d10, animais sem XP,
-- armadura pela região atingida, Aparatação Perfeita (+1 por metro além do alcance base) e Filho do Sol pela Vida perdida no momento.
do $do$
begin
  perform set_config('request.jwt.claims', '{"sub":"b2729a3a-03d5-4f48-80a8-4a10e261ba83","role":"authenticated"}', true);

  update public.spells set
    description = replace(description, 'O sucesso é praticamente garantido apenas em recipientes inconscientes, pois corpos conscientes oferecem resistência através de um conflito entre almas.',
      'Todo corpo vivo resiste, mesmo inconsciente, por um conflito de almas decidido em testes opostos: o conjurador faz o Teste de Feitos Mágicos (CD 12) e o dono do corpo rola 1d20. O salto só acontece se o resultado do conjurador superar o do corpo; no empate, o corpo resiste. A diferença de nível não entra na conta: quem quiser vantagem usa Negação. Cadáveres não resistem.'),
    restrictions = 'Irreversível. Todo corpo vivo resiste por conflito de almas.',
    notes = 'Teste de resistência proposto pelo Claude em 2026-12-09, a validar pelo Mestre.'
  where name = 'Salto de Fé' and campaign_id is null;

  update public.blessings set effect = 'Pode prolongar a duração de um feitiço ativo indefinidamente, pagando metade do custo base do feitiço (o custo original, sem alterações) em Mana a cada extensão, sem precisar conjurá-lo novamente.'
  where name = 'A Estrela';
  update public.blessings set effect = 'Em isolamento, sem aliados por perto, o portador se torna imune a efeitos em geral (feitiços, ilusões, queimaduras etc.), mas continua sofrendo dano. Efeitos de contratos têm prioridade e não são impedidos.'
  where name = 'O Eremita';

  update public.items set description = 'Com qualquer ser domesticado, tem ilimitada liberdade de selar e libertar, armazenando o ser em uma realidade comprimida, na qual fica em transe. Só um ser pode ser libertado por vez, com um intervalo entre uma liberação e a seguinte, definido pelo Mestre. Ao libertar o ser, ele surge a partir do orbe e vai para um ponto aleatório em alcance de 5 m.'
  where name = 'Orbe de Selamento';

  update public.spells set description = 'Exalação de energia vital que estanca imediatamente qualquer sangramento externo, natural ou mágico, como uma cauterização. Não cura hemorragia interna.'
  where name = 'Sopro Curativo' and campaign_id is null;

  update public.spells set description = replace(description, 'A forma pode ser desfeita livremente.', 'A forma usa o status do animal, inclusive a Vida. A forma pode ser desfeita livremente. Ao sofrer dano de morte, a forma animal apenas se desfaz: o druida não morre e volta à forma original.')
  where name = 'Transformação Total' and campaign_id is null;

  update public.spells set description = replace(description, '1d6 de dano', '1d10 de dano')
  where name = 'Granada' and campaign_id is null;

  update public.spells set
    description = 'O conjurador desaparece do ponto original e aparece no local que visualiza mentalmente. A CD é 10 dentro do alcance base e sobe 1 para cada metro além dele.',
    notes = 'CD = 10 + 1 por metro além do alcance base (a CD cadastrada é a base). O alcance base ainda precisa ser registrado.'
  where name = 'Aparatação Perfeita' and campaign_id is null;

  update public.items set description = replace(description, 'a cada 40 de vida sacrificados o dano aumenta em 1d4 de dano mágico e a esfera aumenta seu diâmetro em 5cm.',
    'a cada 40 de Vida perdidos no estado atual o dano aumenta em 1d4 de dano mágico e a esfera aumenta seu diâmetro em 5cm. O bônus depende só da Vida perdida agora, não do total já sacrificado: ao se curar, ele diminui.')
  where name = 'Filho do Sol';

  update public.rule_topics set body_md = replace(body_md, 'Unicórnios não concedem XP.', 'Animais não concedem XP, pois não têm Mana. Unicórnios também não.')
  where slug = 'combate-e-regras-gerais';
  update public.rule_topics set body_md = replace(body_md, '- **Defesas perdem 1d4 por mitigação e não acumulam.**', E'- **Defesas perdem 1d4 por mitigação e não acumulam.**\n- **A mitigação vale pela região atingida:** conta apenas a armadura que cobre a região do golpe.')
  where slug = 'equipamentos-e-desgaste';
end
$do$;

-- Filho do Sol: o bônus segue a Vida perdida no estado atual (Vida máxima − Vida atual).
create or replace function public.sacrifice_life(p_char_item uuid, p_amount integer, p_key text default null)
returns jsonb language plpgsql security definer set search_path to 'public' as $function$
declare ci character_items; ch characters; it items; step int; v_prev jsonb; v_res jsonb; v_new int; v_max int; v_lost int;
begin
  select * into ci from character_items where id = p_char_item for update; if not found then raise exception 'item_nao_encontrado'; end if;
  select * into ch from characters where id = ci.character_id for update;
  perform public._need_gm(ch.campaign_id);
  if p_key is not null then v_prev := public._idem(ch.campaign_id, p_key); if v_prev is not null then return v_prev || '{"replayed":true}'; end if; end if;
  select * into it from items where id = ci.item_id;
  if coalesce(it.properties->>'mechanic', '') <> 'filho_do_sol' then raise exception 'item_sem_mecanica'; end if;
  if not coalesce((ci.state->>'wielded')::boolean, false) then raise exception 'nao_esta_empunhado: o machado precisa estar empunhado'; end if;
  if p_amount is null or p_amount < 1 then raise exception 'quantidade_invalida'; end if;
  if ch.hp_current is null or p_amount > ch.hp_current then raise exception 'vida_insuficiente: o sacrifício não pode exceder a Vida atual (%)', coalesce(ch.hp_current, 0) using errcode = 'P0001'; end if;
  step := (it.properties->>'sacrifice_hp_step')::int;
  v_new := ch.hp_current - p_amount;
  update characters set hp_current = v_new, version = version + 1 where id = ch.id;
  select max_hp into v_max from v_characters where id = ch.id;
  v_lost := greatest(coalesce(v_max, ch.hp_current) - v_new, 0);
  update character_items set state = jsonb_set(state, '{sacrificed}', to_jsonb(v_lost)) where id = p_char_item;
  v_res := jsonb_build_object('sacrificed_now', p_amount, 'sacrificed_total', v_lost, 'extra_d4', v_lost / step, 'extra_magic_damage', (v_lost / step) || 'd4', 'sphere_extra_cm', (v_lost / step) * 5, 'hp_before', ch.hp_current, 'hp_after', v_new);
  perform public._log(ch.campaign_id, ch.id, 'sacrificar_vida', jsonb_build_object('item', it.name, 'quantidade', p_amount), v_res, p_key);
  return v_res;
end $function$;

revoke all on function public.sacrifice_life(uuid, integer, text) from public, anon;
grant execute on function public.sacrifice_life(uuid, integer, text) to authenticated;
